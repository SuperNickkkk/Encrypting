#!/usr/bin/env python3
"""
Compile KET vocabulary from multiple JSON sources into a single structured file.
"""

import json
from pathlib import Path
from typing import List, Dict, Any

def load_json_file(file_path: str) -> List[Dict[str, Any]]:
    """Load JSON data from a file."""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        print(f"Warning: {file_path} not found")
        return []

def merge_vocabulary_units(sources: List[str]) -> List[Dict[str, Any]]:
    """Merge all vocabulary units from multiple sources."""
    all_units = []

    for source in sources:
        units = load_json_file(source)
        if units:
            all_units.extend(units)
            print(f"✓ Loaded {len(units)} units from {source}")

    return all_units

def save_compiled_vocabulary(units: List[Dict[str, Any]], output_paths: List[str]):
    """Save compiled vocabulary to multiple output paths."""
    for output_path in output_paths:
        output_file = Path(output_path)
        output_file.parent.mkdir(parents=True, exist_ok=True)

        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(units, f, ensure_ascii=False, indent=2)

        print(f"✓ Saved {len(units)} units to {output_path}")

def generate_statistics(units: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Generate statistics about the compiled vocabulary."""
    total_words = sum(len(unit.get('words', [])) for unit in units)
    unit_stats = []

    for unit in units:
        unit_name = unit.get('unitName', 'Unknown')
        word_count = len(unit.get('words', []))
        difficulty_levels = {}

        for word in unit.get('words', []):
            level = word.get('difficultyLevel', 0)
            difficulty_levels[level] = difficulty_levels.get(level, 0) + 1

        unit_stats.append({
            'unit': unit_name,
            'words': word_count,
            'difficulty_distribution': difficulty_levels
        })

    return {
        'total_units': len(units),
        'total_words': total_words,
        'unit_breakdown': unit_stats
    }

def main():
    # Source files (will be populated by teammates)
    sources = [
        '/tmp/units_2_1_to_2_4.json',  # processor-daily-life output
        '/Users/xiaoshengli/PROJECTs/eng-typing/ket_units_3_1_to_3_4.json',  # processor-social-leisure output
        '/tmp/units_4_1_to_4_4.json',  # processor-edu-work output (partial)
        '/tmp/unit5_complete.json',  # processor-edu-work output (partial)
        '/tmp/unit6_ket_vocabulary.json',  # processor-unit6 output
    ]

    # Output paths
    outputs = [
        '/Users/xiaoshengli/PROJECTs/eng-typing/frontend/public/data/ket_vocabulary.json',
        '/Users/xiaoshengli/Library/Mobile Documents/iCloud~md~obsidian/Documents/kepano-obsidian/英语学习/ket_vocabulary_compiled.json',
    ]

    print("=" * 60)
    print("KET Vocabulary Compilation")
    print("=" * 60)

    # Merge all vocabulary units
    print("\n📂 Loading vocabulary units...")
    all_units = merge_vocabulary_units(sources)

    if not all_units:
        print("❌ No vocabulary units found. Please check source files.")
        return

    # Generate and display statistics
    print("\n📊 Generating statistics...")
    stats = generate_statistics(all_units)

    print(f"\n✨ Compilation complete!")
    print(f"   Total Units: {stats['total_units']}")
    print(f"   Total Words: {stats['total_words']}")

    # Save compiled vocabulary
    print("\n💾 Saving compiled vocabulary...")
    save_compiled_vocabulary(all_units, outputs)

    print("\n" + "=" * 60)
    print("✅ Compilation successful!")
    print("=" * 60)

    # Display unit breakdown
    print("\n📋 Unit Breakdown:")
    for unit_stat in stats['unit_breakdown']:
        print(f"  • {unit_stat['unit']}: {unit_stat['words']} words")

if __name__ == '__main__':
    main()
