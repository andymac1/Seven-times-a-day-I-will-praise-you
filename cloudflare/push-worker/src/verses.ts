export interface PushVerse {
  reference: string;
  text: string;
}

const PUSH_VERSES: PushVerse[] = [
  { reference: 'Psalm 119:164', text: 'Seven times a day, I praise you, because of your righteous ordinances.' },
  { reference: 'Psalm 113:3', text: 'From the rising of the sun to its going down, the Lord’s name is to be praised.' },
  { reference: 'Psalm 118:24', text: 'This is the day that the Lord has made. We will rejoice and be glad in it!' },
  { reference: 'Psalm 107:1', text: 'Give thanks to the Lord, for he is good, for his loving kindness endures forever.' },
  { reference: '1 Thessalonians 5:18', text: 'In everything give thanks, for this is the will of God in Christ Jesus toward you.' },
  { reference: 'Psalm 103:1', text: 'Praise the Lord, my soul! All that is within me, praise his holy name!' },
  { reference: 'Psalm 145:2', text: 'Every day I will praise you. I will extol your name forever and ever.' },
  { reference: 'Psalm 34:1', text: 'I will bless the Lord at all times. His praise will always be in my mouth.' },
  { reference: 'Lamentations 3:22-23', text: 'It is because of the Lord’s loving kindnesses that we are not consumed. They are new every morning.' },
  { reference: 'Psalm 150:6', text: 'Let everything that has breath praise the Lord! Praise the Lord!' },
  { reference: 'Psalm 9:1', text: 'I will give thanks to the Lord with my whole heart. I will tell of all your marvelous works.' },
  { reference: 'Psalm 136:1', text: 'Give thanks to the Lord, for he is good, for his loving kindness endures forever.' },
  { reference: 'Hebrews 13:15', text: 'Through him, then, let us offer up a sacrifice of praise to God continually.' },
  { reference: 'Psalm 100:4', text: 'Enter into his gates with thanksgiving, and into his courts with praise.' },
];

export function getWatchLabel(index: number, total: number, hhmm: string): string {
  if (total === 7) {
    const labels = [
      'First Light',
      'Morning Watch',
      'Midmorning',
      'Noon Stillness',
      'Afternoon',
      'Evening Praise',
      'Night Watch',
    ];
    return labels[index] ?? `Moment ${index + 1}`;
  }
  const [hStr, mStr] = hhmm.split(':');
  const mins = (Number.parseInt(hStr, 10) || 0) * 60 + (Number.parseInt(mStr, 10) || 0);
  if (mins < 600) return 'Morning';
  if (mins < 750) return 'Midday';
  if (mins < 1050) return 'Afternoon';
  return 'Evening';
}

export function getVerseForPush(dateKey: string, slotIndex: number): PushVerse {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const idx = (hash + slotIndex * 3) % PUSH_VERSES.length;
  return PUSH_VERSES[idx];
}
