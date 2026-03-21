/**
 * Fix Avatar API
 * Server endpoint to fix corrupted avatar files in Supabase Storage
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId } = body

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'Missing userId' },
        { status: 400 }
      )
    }

    console.log('🔧 Fixing avatar for user:', userId)

    // List all files in the user-avatars folder to find the user's avatar
    const { data: files, error: listError } = await supabase
      .storage
      .from('avatars')
      .list('user-avatars', {
        search: userId,
      })

    if (listError) {
      console.error('❌ Failed to list files:', listError)
      throw listError
    }

    console.log('📂 Found files:', files?.length || 0)

    // Find the specific user's avatar file
    const userFile = files?.find(f => f.name.startsWith(userId))

    if (!userFile) {
      return NextResponse.json(
        { success: false, error: 'No avatar file found for this user' },
        { status: 404 }
      )
    }

    const filePath = `user-avatars/${userFile.name}`
    console.log('📁 Found file:', filePath)

    // Download the current file
    const { data: fileData, error: downloadError } = await supabase
      .storage
      .from('avatars')
      .download(filePath)

    if (downloadError) {
      console.error('❌ Failed to download file:', downloadError)
      throw downloadError
    }

    console.log('📥 Downloaded file size:', fileData?.size || 0, 'bytes')

    // Convert to ArrayBuffer and check if it's corrupted (multipart)
    const arrayBuffer = await fileData?.arrayBuffer()
    const uint8Array = new Uint8Array(arrayBuffer!)

    // Check for PNG signature
    const isPNG = uint8Array[0] === 0x89 &&
                  uint8Array[1] === 0x50 &&
                  uint8Array[2] === 0x4E &&
                  uint8Array[3] === 0x47

    // Check for multipart form boundary
    const isMultipart = uint8Array[0] === 0x2D && // '-'
                      uint8Array[1] === 0x2D &&
                      uint8Array[2] === 0x2D &&
                      uint8Array[3] === 0x2D &&
                      uint8Array[4] === 0x2D &&
                      uint8Array[5] === 0x2D

    console.log('🔍 File analysis:')
    console.log('   isPNG:', isPNG)
    console.log('   isMultipart:', isMultipart)

    if (isPNG && !isMultipart) {
      return NextResponse.json({
        success: true,
        message: 'Avatar file is already correct (PNG format)',
        needsFix: false,
      })
    }

    // Extract PNG from multipart wrapper
    let pngData: Uint8Array

    if (isMultipart) {
      // Find PNG start
      let pngStart = -1
      for (let i = 0; i < uint8Array.length - 8; i++) {
        if (uint8Array[i] === 0x89 &&
            uint8Array[i + 1] === 0x50 &&
            uint8Array[i + 2] === 0x4E &&
            uint8Array[i + 3] === 0x47 &&
            uint8Array[i + 4] === 0x0D &&
            uint8Array[i + 5] === 0x0A &&
            uint8Array[i + 6] === 0x1A &&
            uint8Array[i + 7] === 0x0A) {
          pngStart = i
          break
        }
      }

      if (pngStart === -1) {
        return NextResponse.json(
          { success: false, error: 'Could not find PNG data in file' },
          { status: 500 }
        )
      }

      // Find PNG end (IEND chunk)
      let pngEnd = -1
      for (let i = Math.min(pngStart + 10 * 1024 * 1024, uint8Array.length); i >= pngStart + 8; i--) {
        if (uint8Array[i] === 0x49 &&
            uint8Array[i + 1] === 0x45 &&
            uint8Array[i + 2] === 0x4E &&
            uint8Array[i + 3] === 0x44) {
          pngEnd = i + 8 // IEND + 4 bytes length + 4 bytes CRC
          break
        }
      }

      if (pngEnd === -1) {
        return NextResponse.json(
          { success: false, error: 'Could not find PNG end marker' },
          { status: 500 }
        )
      }

      pngData = uint8Array.slice(pngStart, pngEnd)
      console.log('✅ Extracted PNG data:', pngData.length, 'bytes')
    } else {
      return NextResponse.json(
        { success: false, error: 'Unknown file format' },
        { status: 500 }
      )
    }

    // Create Blob and upload
    const blob = new Blob([pngData as unknown as BlobPart], { type: 'image/png' })

    console.log('📤 Uploading fixed PNG...')

    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('avatars')
      .upload(filePath, blob, {
        contentType: 'image/png',
        upsert: true,
      })

    if (uploadError) {
      console.error('❌ Upload failed:', uploadError)
      throw uploadError
    }

    console.log('✅ Avatar fixed successfully!')

    return NextResponse.json({
      success: true,
      message: 'Avatar file fixed and re-uploaded',
      needsFix: true,
      path: filePath,
      originalSize: uint8Array.length,
      fixedSize: pngData.length,
    })

  } catch (error) {
    console.error('❌ Fix avatar failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fix avatar',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    )
  }
}
