export type BibleVersion = 'WEB' | 'KJV' | 'ESV' | 'NASB' | 'NKJV' | 'NIV';
export type TimeOfDayBucket = 'morning' | 'midday' | 'evening' | 'any';

export interface CatalogVerse {
  id: string;
  reference: string;
  text: string;
  kjvText?: string;
  timeOfDay: TimeOfDayBucket;
  isCustom?: boolean;
}

export interface PushVerse {
  id: string;
  reference: string;
  text: string;
  version: BibleVersion;
  isCustom: boolean;
}

// Mirrors src/data/verses.ts so lock-screen push alerts match the app's exact verse for each watch.
export const PRAISE_VERSES: CatalogVerse[] = [
  {
    id: 'ps-119-164',
    reference: 'Psalm 119:164',
    text: 'Seven times a day, I praise you, because of your righteous ordinances.',
    kjvText: 'Seven times a day do I praise thee because of thy righteous judgments.',
    timeOfDay: 'any',
  },
  {
    id: 'ps-113-3',
    reference: 'Psalm 113:3',
    text: 'From the rising of the sun to its going down, Yahweh’s name is to be praised.',
    kjvText: 'From the rising of the sun unto the going down of the same the LORD’s name is to be praised.',
    timeOfDay: 'morning',
  },
  {
    id: 'lam-3-22-23',
    reference: 'Lamentations 3:22–23',
    text: 'It is because of the Lord’s loving kindnesses that we are not consumed, because his compassions do not fail. They are new every morning; great is your faithfulness.',
    kjvText: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-92-1-2',
    reference: 'Psalm 92:1–2',
    text: 'It is a good thing to give thanks to the Lord, to sing praises to your name, Most High; to proclaim your loving kindness in the morning, and your faithfulness every night.',
    kjvText: 'It is a good thing to give thanks unto the LORD, and to sing praises unto thy name, O most High: To shew forth thy lovingkindness in the morning, and thy faithfulness every night.',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-118-24',
    reference: 'Psalm 118:24',
    text: 'This is the day that the Lord has made. We will rejoice and be glad in it.',
    kjvText: 'This is the day which the LORD hath made; we will rejoice and be glad in it.',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-5-3',
    reference: 'Psalm 5:3',
    text: 'Lord, in the morning you will hear my voice. In the morning I will lay my requests before you, and will watch expectantly.',
    kjvText: 'My voice shalt thou hear in the morning, O LORD; in the morning will I direct my prayer unto thee, and will look up.',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-143-8',
    reference: 'Psalm 143:8',
    text: 'Cause me to hear your loving kindness in the morning, for I trust in you. Cause me to know the way in which I should walk, for I lift up my soul to you.',
    kjvText: 'Cause me to hear thy lovingkindness in the morning; for in thee do I trust: cause me to know the way wherein I should walk; for I lift up my soul unto thee.',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-103-1-2',
    reference: 'Psalm 103:1–2',
    text: 'Praise the Lord, my soul! All that is within me, praise his holy name! Praise the Lord, my soul, and do not forget all his benefits.',
    kjvText: 'Bless the LORD, O my soul: and all that is within me, bless his holy name. Bless the LORD, O my soul, and forget not all his benefits.',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-145-2',
    reference: 'Psalm 145:2',
    text: 'Every day I will praise you. I will extol your name forever and ever.',
    kjvText: 'Every day will I bless thee; and I will praise thy name for ever and ever.',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-100-4-5',
    reference: 'Psalm 100:4–5',
    text: 'Enter into his gates with thanksgiving, and into his courts with praise. Give thanks to him, and bless his name. For the Lord is good. His loving kindness endures forever, his faithfulness to all generations.',
    kjvText: 'Enter into his gates with thanksgiving, and into his courts with praise: be thankful unto him, and bless his name. For the LORD is good; his mercy is everlasting; and his truth endureth to all generations.',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-34-1',
    reference: 'Psalm 34:1',
    text: 'I will bless the Lord at all times. His praise will always be in my mouth.',
    kjvText: 'I will bless the LORD at all times: his praise shall continually be in my mouth.',
    timeOfDay: 'midday',
  },
  {
    id: '1-thess-5-16-18',
    reference: '1 Thessalonians 5:16–18',
    text: 'Always rejoice. Pray without ceasing. In everything give thanks, for this is the will of God in Christ Jesus toward you.',
    kjvText: 'Rejoice evermore. Pray without ceasing. In every thing give thanks: for this is the will of God in Christ Jesus concerning you.',
    timeOfDay: 'midday',
  },
  {
    id: 'phil-4-4-7',
    reference: 'Philippians 4:4–7',
    text: 'Rejoice in the Lord always! Again I will say, Rejoice! ... In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God.',
    kjvText: 'Rejoice in the Lord alway: and again I say, Rejoice. ... Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-28-7',
    reference: 'Psalm 28:7',
    text: 'The Lord is my strength and my shield. My heart has trusted in him, and I am helped. Therefore my heart greatly rejoices. With my song I will thank him.',
    kjvText: 'The LORD is my strength and my shield; my heart trusted in him, and I am helped: therefore my heart greatly rejoiceth; and with my song will I praise him.',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-19-1',
    reference: 'Psalm 19:1',
    text: 'The heavens declare the glory of God. The expanse shows his handiwork.',
    kjvText: 'The heavens declare the glory of God; and the firmament sheweth his handywork.',
    timeOfDay: 'any',
  },
  {
    id: 'ps-139-14',
    reference: 'Psalm 139:14',
    text: 'I will give thanks to you, for I am fearfully and wonderfully made. Your works are wonderful. My soul knows that very well.',
    kjvText: 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.',
    timeOfDay: 'any',
  },
  {
    id: 'ps-136-1',
    reference: 'Psalm 136:1',
    text: 'Give thanks to the Lord, for he is good, for his loving kindness endures forever.',
    kjvText: 'O give thanks unto the LORD; for he is good: for his mercy endureth for ever.',
    timeOfDay: 'any',
  },
  {
    id: 'col-3-15-17',
    reference: 'Colossians 3:15–17',
    text: 'And let the peace of God rule in your hearts, to which also you were called in one body, and be thankful. ... Whatever you do, in word or in deed, do all in the name of the Lord Jesus, giving thanks to God the Father through him.',
    kjvText: 'And let the peace of God rule in your hearts, to the which also ye are called in one body; and be ye thankful. ... And whatsoever ye do in word or deed, do all in the name of the Lord Jesus, giving thanks to God and the Father by him.',
    timeOfDay: 'any',
  },
  {
    id: 'eph-5-19-20',
    reference: 'Ephesians 5:19–20',
    text: 'Speaking to one another in psalms, hymns, and spiritual songs; singing and making melody in your heart to the Lord; giving thanks always concerning all things in the name of our Lord Jesus Christ to God, even the Father.',
    kjvText: 'Speaking to yourselves in psalms and hymns and spiritual songs, singing and making melody in your heart to the Lord; Giving thanks always for all things unto God and the Father in the name of our Lord Jesus Christ.',
    timeOfDay: 'any',
  },
  {
    id: 'heb-13-15',
    reference: 'Hebrews 13:15',
    text: 'Through him, then, let us offer up a sacrifice of praise to God continually, that is, the fruit of lips which proclaim allegiance to his name.',
    kjvText: 'By him therefore let us offer the sacrifice of praise to God continually, that is, the fruit of our lips giving thanks to his name.',
    timeOfDay: 'any',
  },
  {
    id: 'ps-146-1-2',
    reference: 'Psalm 146:1–2',
    text: 'Praise the Lord! Praise the Lord, my soul. While I live, I will praise the Lord. I will sing praises to my God as long as I exist.',
    kjvText: 'Praise ye the LORD. Praise the LORD, O my soul. While I live will I praise the LORD: I will sing praises unto my God while I have any being.',
    timeOfDay: 'any',
  },
  {
    id: 'ps-107-1',
    reference: 'Psalm 107:1',
    text: 'Give thanks to the Lord, for he is good, for his loving kindness endures forever.',
    kjvText: 'O give thanks unto the LORD, for he is good: for his mercy endureth for ever.',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-63-3-4',
    reference: 'Psalm 63:3–4',
    text: 'Because your loving kindness is better than life, my lips shall praise you. So I will bless you while I live. I will lift up my hands in your name.',
    kjvText: 'Because thy lovingkindness is better than life, my lips shall praise thee. Thus will I bless thee while I live: I will lift up my hands in thy name.',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-42-8',
    reference: 'Psalm 42:8',
    text: 'The Lord will command his loving kindness in the daytime. In the night his song shall be with me: a prayer to the God of my life.',
    kjvText: 'Yet the LORD will command his lovingkindness in the daytime, and in the night his song shall be with me, and my prayer unto the God of my life.',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-150-6',
    reference: 'Psalm 150:6',
    text: 'Let everything that has breath praise the Lord! Praise the Lord!',
    kjvText: 'Let every thing that hath breath praise the LORD. Praise ye the LORD.',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-4-8',
    reference: 'Psalm 4:8',
    text: 'In peace I will both lay myself down and sleep, for you alone, Lord, make me live in safety.',
    kjvText: 'I will both lay me down in peace, and sleep: for thou, LORD, only makest me dwell in safety.',
    timeOfDay: 'evening',
  },
  {
    id: 'isa-25-1',
    reference: 'Isaiah 25:1',
    text: 'O Lord, you are my God. I will exalt you! I will praise your name, for you have done wonderful things, your counsels of old are faithfulness and truth.',
    kjvText: 'O LORD, thou art my God; I will exalt thee, I will praise thy name; for thou hast done wonderful things; thy counsels of old are faithfulness and truth.',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-95-1-2',
    reference: 'Psalm 95:1–2',
    text: 'Oh come, let us sing to the Lord. Let us shout aloud to the rock of our salvation! Let us come before his presence with thanksgiving.',
    kjvText: 'O come, let us sing unto the LORD: let us make a joyful noise to the rock of our salvation. Let us come before his presence with thanksgiving, and make a joyful noise unto him with psalms.',
    timeOfDay: 'any',
  },
  {
    id: 'ps-9-7-8',
    reference: 'Psalm 9:7–8',
    text: 'But Yahweh reigns forever. He has prepared his throne for judgment. He will judge the world in righteousness. He will administer judgment to the peoples in uprightness.',
    kjvText: 'But the LORD shall endure for ever: he hath prepared his throne for judgment. And he shall judge the world in righteousness, he shall minister judgment to the people in uprightness.',
    timeOfDay: 'any',
  },
  {
    id: 'ps-119-137',
    reference: 'Psalm 119:137',
    text: 'You are righteous, Yahweh. Your judgments are upright.',
    kjvText: 'Righteous art thou, O LORD, and upright are thy judgments.',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-89-14',
    reference: 'Psalm 89:14',
    text: 'Righteousness and justice are the foundation of your throne. Loving kindness and truth go before your face.',
    kjvText: 'Justice and judgment are the habitation of thy throne: mercy and truth shall go before thy face.',
    timeOfDay: 'evening',
  },
];

// Exact same FNV-1a hash used in src/data/verses.ts
function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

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

export function getVerseForPush(
  dateKey: string,
  slotIndex: number,
  totalSlots: number,
  bibleVersion: BibleVersion = 'WEB',
  hiddenVerseIds: string[] = [],
  customVerses: CatalogVerse[] = [],
): PushVerse {
  const hiddenSet = new Set(hiddenVerseIds);
  const visibleDefaults = PRAISE_VERSES.filter((v) => !hiddenSet.has(v.id));
  const combined = [...customVerses, ...visibleDefaults];
  const library = combined.length > 0 ? combined : PRAISE_VERSES;

  const ratio = totalSlots <= 1 ? 0.5 : slotIndex / (totalSlots - 1);
  const bucket: TimeOfDayBucket =
    ratio < 0.3 ? 'morning' : ratio < 0.72 ? 'midday' : 'evening';

  const candidates = library.filter(
    (v) => v.timeOfDay === bucket || v.timeOfDay === 'any',
  );
  const pool = candidates.length > 0 ? candidates : library;

  const seed = hashString(`${dateKey}:${slotIndex}`);
  const picked = pool[seed % pool.length];

  if (bibleVersion === 'KJV') {
    return {
      id: picked.id,
      reference: picked.reference,
      text: picked.kjvText?.trim() || picked.text,
      version: 'KJV',
      isCustom: Boolean(picked.isCustom),
    };
  }

  // For ESV, caller may upgrade text live at send time using env.ESV_API_KEY;
  // default cleanly to WEB without mislabeling.
  return {
    id: picked.id,
    reference: picked.reference,
    text: picked.text,
    version: 'WEB',
    isCustom: Boolean(picked.isCustom),
  };
}
