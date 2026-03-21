'use client'

/**
 * Fix Avatar Page
 * Browser-based page to fix corrupted avatar files in Supabase Storage
 * This page runs in the user's browser context with their authentication
 */

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function FixAvatarPage() {
  const [status, setStatus] = useState<'idle' | 'fixing' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [details, setDetails] = useState('')

  async function fixAvatar() {
    setStatus('fixing')
    setMessage('正在检测并修复头像文件...')
    setDetails('')

    try {
      const userId = 'user_1771912310814_gznfng'

      // List files to find the user's avatar
      const { data: files, error: listError } = await supabase
        .storage
        .from('avatars')
        .list('user-avatars', {
          search: userId,
        })

      if (listError) {
        throw new Error(`Failed to list files: ${listError.message}`)
      }

      const userFile = files?.find(f => f.name.startsWith(userId))

      if (!userFile) {
        throw new Error('No avatar file found for this user')
      }

      const filePath = `user-avatars/${userFile.name}`
      setDetails(`Found file: ${filePath}`)

      // Download the file
      const { data: fileData, error: downloadError } = await supabase
        .storage
        .from('avatars')
        .download(filePath)

      if (downloadError) {
        throw new Error(`Failed to download: ${downloadError.message}`)
      }

      const arrayBuffer = await fileData.arrayBuffer()
      const uint8Array = new Uint8Array(arrayBuffer)

      setDetails(`Downloaded: ${uint8Array.length} bytes`)

      // Check if corrupted (multipart wrapper)
      const isMultipart = uint8Array[0] === 0x2D && uint8Array[1] === 0x2D
      const isPNG = uint8Array[0] === 0x89 && uint8Array[1] === 0x50

      if (isPNG && !isMultipart) {
        setStatus('success')
        setMessage('头像文件格式正确，无需修复！')
        return
      }

      if (!isMultipart) {
        throw new Error('Unknown file format')
      }

      setDetails(`File is corrupted (multipart wrapper), extracting PNG...`)

      // Extract PNG from multipart wrapper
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
        throw new Error('Could not find PNG data in file')
      }

      // Find PNG end
      let pngEnd = -1
      for (let i = Math.min(pngStart + 10 * 1024 * 1024, uint8Array.length); i >= pngStart + 8; i--) {
        if (uint8Array[i] === 0x49 &&
            uint8Array[i + 1] === 0x45 &&
            uint8Array[i + 2] === 0x4E &&
            uint8Array[i + 3] === 0x44) {
          pngEnd = i + 8
          break
        }
      }

      if (pngEnd === -1) {
        throw new Error('Could not find PNG end marker')
      }

      const pngData = uint8Array.slice(pngStart, pngEnd)
      setDetails(`Extracted PNG: ${pngData.length} bytes`)

      // Create Blob and upload
      const blob = new Blob([pngData], { type: 'image/png' })

      setDetails('Uploading fixed PNG...')

      const { error: uploadError } = await supabase
        .storage
        .from('avatars')
        .upload(filePath, blob, {
          contentType: 'image/png',
          upsert: true,
        })

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`)
      }

      setStatus('success')
      setMessage('头像修复成功！')
      setDetails(`Original: ${uint8Array.length} bytes → Fixed: ${pngData.length} bytes`)

    } catch (error) {
      setStatus('error')
      setMessage('修复失败：' + (error instanceof Error ? error.message : String(error)))
      setDetails(error instanceof Error ? (error.stack || '') : '')
    }
  }

  return (
    <div style={{
      maxWidth: '600px',
      margin: '50px auto',
      padding: '20px',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <h1>修复头像文件</h1>

      <p>此页面将修复 Supabase Storage 中损坏的头像文件。</p>

      {status === 'idle' && (
        <button
          onClick={fixAvatar}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            backgroundColor: '#3B82F6',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          开始修复
        </button>
      )}

      {status === 'fixing' && (
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <div style={{ fontSize: '24px', marginBottom: '10px' }}>🔧</div>
          <div>{message}</div>
          {details && <div style={{ fontSize: '14px', color: '#666', marginTop: '10px' }}>{details}</div>}
        </div>
      )}

      {status === 'success' && (
        <div style={{
          padding: '20px',
          backgroundColor: '#D1FAE5',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '10px' }}>✅</div>
          <div style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>{message}</div>
          <div style={{ fontSize: '14px', color: '#065F46' }}>{details}</div>
          <button
            onClick={() => window.location.href = '/english'}
            style={{
              marginTop: '20px',
              padding: '8px 16px',
              backgroundColor: '#059669',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
          >
            返回主页测试头像
          </button>
        </div>
      )}

      {status === 'error' && (
        <div style={{
          padding: '20px',
          backgroundColor: '#FEE2E2',
          borderRadius: '8px'
        }}>
          <div style={{ fontSize: '24px', marginBottom: '10px' }}>❌</div>
          <div style={{ fontWeight: 'bold', marginBottom: '10px' }}>{message}</div>
          <div style={{ fontSize: '12px', color: '#991B1B', wordBreak: 'break-word' }}>{details}</div>
          <button
            onClick={() => {
              setStatus('idle')
              setMessage('')
              setDetails('')
            }}
            style={{
              marginTop: '20px',
              padding: '8px 16px',
              backgroundColor: '#DC2626',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer'
            }}
          >
            重试
          </button>
        </div>
      )}
    </div>
  )
}
