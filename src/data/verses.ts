import type { BibleVersion, PraiseVerse } from '../types';

// Curated public-domain praise Scriptures (World English Bible / King James tradition)
// paired with gentle gratitude and reflection prompts.
export const PRAISE_VERSES: PraiseVerse[] = [
  {
    id: 'ps-119-164',
    reference: 'Psalm 119:164',
    text: 'Seven times a day, I praise you, because of your righteous ordinances.',
    prompt: 'What is one right, good, or steady thing God has placed in your day right now?',
    theme: 'Gratitude',
    timeOfDay: 'any',
  },
  {
    id: 'ps-113-3',
    reference: 'Psalm 113:3',
    text: 'From the rising of the sun to its going down, Yahweh’s name is to be praised.',
    prompt: 'As the morning light begins this day, what new mercy are you welcoming with thankfulness?',
    theme: 'Creation',
    timeOfDay: 'morning',
  },
  {
    id: 'lam-3-22-23',
    reference: 'Lamentations 3:22–23',
    text: 'It is because of the Lord’s loving kindnesses that we are not consumed, because his compassions do not fail. They are new every morning; great is your faithfulness.',
    prompt: 'Name one small way you have seen God’s faithfulness carry you into today.',
    theme: 'Mercy',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-92-1-2',
    reference: 'Psalm 92:1–2',
    text: 'It is a good thing to give thanks to the Lord, to sing praises to your name, Most High; to proclaim your loving kindness in the morning, and your faithfulness every night.',
    prompt: 'Offer a quiet word of praise for who God is before the tasks of this hour begin.',
    theme: 'Gratitude',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-118-24',
    reference: 'Psalm 118:24',
    text: 'This is the day that the Lord has made. We will rejoice and be glad in it.',
    prompt: 'What simple gift in this present hour brings gladness to your heart?',
    theme: 'Gratitude',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-5-3',
    reference: 'Psalm 5:3',
    text: 'Lord, in the morning you will hear my voice. In the morning I will lay my requests before you, and will watch expectantly.',
    prompt: 'What are you entrusting to God today, and what can you thank Him for in advance?',
    theme: 'Peace',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-143-8',
    reference: 'Psalm 143:8',
    text: 'Cause me to hear your loving kindness in the morning, for I trust in you. Cause me to know the way in which I should walk, for I lift up my soul to you.',
    prompt: 'Pause to remember one truth about God’s love that quiets any rush within you.',
    theme: 'Peace',
    timeOfDay: 'morning',
  },
  {
    id: 'ps-103-1-2',
    reference: 'Psalm 103:1–2',
    text: 'Praise the Lord, my soul! All that is within me, praise his holy name! Praise the Lord, my soul, and do not forget all his benefits.',
    prompt: 'Pause in the middle of your day and recall three specific blessings you might otherwise overlook.',
    theme: 'Provision',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-145-2',
    reference: 'Psalm 145:2',
    text: 'Every day I will praise you. I will extol your name forever and ever.',
    prompt: 'What part of your ordinary routine right now can become an offering of praise?',
    theme: 'Gratitude',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-100-4-5',
    reference: 'Psalm 100:4–5',
    text: 'Enter into his gates with thanksgiving, and into his courts with praise. Give thanks to him, and bless his name. For the Lord is good. His loving kindness endures forever, his faithfulness to all generations.',
    prompt: 'Thank God for one unchanging part of His character that anchors your afternoon.',
    theme: 'Mercy',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-34-1',
    reference: 'Psalm 34:1',
    text: 'I will bless the Lord at all times. His praise will always be in my mouth.',
    prompt: 'Even amidst busyness or challenge, what is one reason you can still bless God right now?',
    theme: 'Strength',
    timeOfDay: 'midday',
  },
  {
    id: '1-thess-5-16-18',
    reference: '1 Thessalonians 5:16–18',
    text: 'Always rejoice. Pray without ceasing. In everything give thanks, for this is the will of God in Christ Jesus toward you.',
    prompt: 'Look around your immediate surroundings—what person, provision, or moment can you give thanks for?',
    theme: 'Gratitude',
    timeOfDay: 'midday',
  },
  {
    id: 'phil-4-4-7',
    reference: 'Philippians 4:4–7',
    text: 'Rejoice in the Lord always! Again I will say, Rejoice! ... In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God.',
    prompt: 'Trade one worry you are carrying right now for a specific prayer of thanksgiving.',
    theme: 'Peace',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-28-7',
    reference: 'Psalm 28:7',
    text: 'The Lord is my strength and my shield. My heart has trusted in him, and I am helped. Therefore my heart greatly rejoices. With my song I will thank him.',
    prompt: 'Where have you felt God give you quiet strength or help so far today?',
    theme: 'Strength',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-19-1',
    reference: 'Psalm 19:1',
    text: 'The heavens declare the glory of God. The expanse shows his handiwork.',
    prompt: 'Notice the sky, light, or nature near you for a moment. What beauty in creation moves you to praise?',
    theme: 'Creation',
    timeOfDay: 'any',
  },
  {
    id: 'ps-139-14',
    reference: 'Psalm 139:14',
    text: 'I will give thanks to you, for I am fearfully and wonderfully made. Your works are wonderful. My soul knows that very well.',
    prompt: 'Take a slow breath and thank God for the gift of life, breath, and His careful design.',
    theme: 'Creation',
    timeOfDay: 'any',
  },
  {
    id: 'ps-136-1',
    reference: 'Psalm 136:1',
    text: 'Give thanks to the Lord, for he is good, for his loving kindness endures forever.',
    prompt: 'How have you experienced the gentleness or patience of God’s mercy this week?',
    theme: 'Mercy',
    timeOfDay: 'any',
  },
  {
    id: 'col-3-15-17',
    reference: 'Colossians 3:15–17',
    text: 'And let the peace of God rule in your hearts, to which also you were called in one body, and be thankful. ... Whatever you do, in word or in deed, do all in the name of the Lord Jesus, giving thanks to God the Father through him.',
    prompt: 'Who is someone in your community or family you feel grateful for right now?',
    theme: 'Peace',
    timeOfDay: 'any',
  },
  {
    id: 'eph-5-19-20',
    reference: 'Ephesians 5:19–20',
    text: 'Speaking to one another in psalms, hymns, and spiritual songs; singing and making melody in your heart to the Lord; giving thanks always concerning all things in the name of our Lord Jesus Christ to God, even the Father.',
    prompt: 'What unexpected provision or answered prayer deserves a moment of gratitude today?',
    theme: 'Provision',
    timeOfDay: 'any',
  },
  {
    id: 'heb-13-15',
    reference: 'Hebrews 13:15',
    text: 'Through him, then, let us offer up a sacrifice of praise to God continually, that is, the fruit of lips which proclaim allegiance to his name.',
    prompt: 'Speak or write one sentence of pure adoration to God without asking for anything.',
    theme: 'Gratitude',
    timeOfDay: 'any',
  },
  {
    id: 'ps-146-1-2',
    reference: 'Psalm 146:1–2',
    text: 'Praise the Lord! Praise the Lord, my soul. While I live, I will praise the Lord. I will sing praises to my God as long as I exist.',
    prompt: 'What memory of God’s past goodness strengthens your faith in this season?',
    theme: 'Strength',
    timeOfDay: 'any',
  },
  {
    id: 'ps-107-1',
    reference: 'Psalm 107:1',
    text: 'Give thanks to the Lord, for he is good, for his loving kindness endures forever.',
    prompt: 'Recall a moment today when you felt provided for, protected, or guided.',
    theme: 'Provision',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-63-3-4',
    reference: 'Psalm 63:3–4',
    text: 'Because your loving kindness is better than life, my lips shall praise you. So I will bless you while I live. I will lift up my hands in your name.',
    prompt: 'As the day winds down, what reminded you today that God’s love is enough?',
    theme: 'Mercy',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-42-8',
    reference: 'Psalm 42:8',
    text: 'The Lord will command his loving kindness in the daytime. In the night his song shall be with me: a prayer to the God of my life.',
    prompt: 'What quiet grace from today do you want to hold onto as evening settles in?',
    theme: 'Peace',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-150-6',
    reference: 'Psalm 150:6',
    text: 'Let everything that has breath praise the Lord! Praise the Lord!',
    prompt: 'Before resting tonight, name one blessing from today that you want to return to God in praise.',
    theme: 'Creation',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-4-8',
    reference: 'Psalm 4:8',
    text: 'In peace I will both lay myself down and sleep, for you alone, Lord, make me live in safety.',
    prompt: 'Release the unfinished work of today and thank God for the gift of rest and peace.',
    theme: 'Peace',
    timeOfDay: 'evening',
  },
  {
    id: 'isa-25-1',
    reference: 'Isaiah 25:1',
    text: 'O Lord, you are my God. I will exalt you! I will praise your name, for you have done wonderful things, your counsels of old are faithfulness and truth.',
    prompt: 'Look back across this day—where did you glimpse God’s steady faithfulness?',
    theme: 'Strength',
    timeOfDay: 'evening',
  },
  {
    id: 'ps-95-1-2',
    reference: 'Psalm 95:1–2',
    text: 'Oh come, let us sing to the Lord. Let us shout aloud to the rock of our salvation! Let us come before his presence with thanksgiving.',
    prompt: 'What makes God feel near to you as a rock and refuge in this season of life?',
    theme: 'Strength',
    timeOfDay: 'any',
  },
  {
    id: 'ps-9-7-8',
    reference: 'Psalm 9:7–8',
    text: 'But Yahweh reigns forever. He has prepared his throne for judgment. He will judge the world in righteousness. He will administer judgment to the peoples in uprightness.',
    prompt: 'How does knowing God judges all things righteously steady your heart today?',
    theme: 'Judgment',
    timeOfDay: 'any',
  },
  {
    id: 'ps-119-137',
    reference: 'Psalm 119:137',
    text: 'You are righteous, Yahweh. Your judgments are upright.',
    prompt: 'Where have you seen the goodness and fairness of God’s ways in your life recently?',
    theme: 'Judgment',
    timeOfDay: 'midday',
  },
  {
    id: 'ps-89-14',
    reference: 'Psalm 89:14',
    text: 'Righteousness and justice are the foundation of your throne. Loving kindness and truth go before your face.',
    prompt: 'Praise God for holding perfect justice and steadfast mercy together as one.',
    theme: 'Judgment',
    timeOfDay: 'evening',
  },
];

const VERSE_TRANSLATIONS: Record<
  string,
  Record<Exclude<BibleVersion, 'WEB' | 'ESV' | 'NASB' | 'NKJV' | 'NIV'>, string>
> = {
  'ps-119-164': {
    KJV: 'Seven times a day do I praise thee because of thy righteous judgments.',
  },
  'ps-113-3': {
    KJV: 'From the rising of the sun unto the going down of the same the LORD’s name is to be praised.',
  },
  'lam-3-22-23': {
    KJV: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.',
  },
  'ps-92-1-2': {
    KJV: 'It is a good thing to give thanks unto the LORD, and to sing praises unto thy name, O most High: To shew forth thy lovingkindness in the morning, and thy faithfulness every night.',
  },
  'ps-118-24': {
    KJV: 'This is the day which the LORD hath made; we will rejoice and be glad in it.',
  },
  'ps-5-3': {
    KJV: 'My voice shalt thou hear in the morning, O LORD; in the morning will I direct my prayer unto thee, and will look up.',
  },
  'ps-143-8': {
    KJV: 'Cause me to hear thy lovingkindness in the morning; for in thee do I trust: cause me to know the way wherein I should walk; for I lift up my soul unto thee.',
  },
  'ps-103-1-2': {
    KJV: 'Bless the LORD, O my soul: and all that is within me, bless his holy name. Bless the LORD, O my soul, and forget not all his benefits.',
  },
  'ps-145-2': {
    KJV: 'Every day will I bless thee; and I will praise thy name for ever and ever.',
  },
  'ps-100-4-5': {
    KJV: 'Enter into his gates with thanksgiving, and into his courts with praise: be thankful unto him, and bless his name. For the LORD is good; his mercy is everlasting; and his truth endureth to all generations.',
  },
  'ps-34-1': {
    KJV: 'I will bless the LORD at all times: his praise shall continually be in my mouth.',
  },
  '1-thess-5-16-18': {
    KJV: 'Rejoice evermore. Pray without ceasing. In every thing give thanks: for this is the will of God in Christ Jesus concerning you.',
  },
  'phil-4-4-7': {
    KJV: 'Rejoice in the Lord alway: and again I say, Rejoice. ... Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.',
  },
  'ps-28-7': {
    KJV: 'The LORD is my strength and my shield; my heart trusted in him, and I am helped: therefore my heart greatly rejoiceth; and with my song will I praise him.',
  },
  'ps-19-1': {
    KJV: 'The heavens declare the glory of God; and the firmament sheweth his handywork.',
  },
  'ps-139-14': {
    KJV: 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.',
  },
  'ps-136-1': {
    KJV: 'O give thanks unto the LORD; for he is good: for his mercy endureth for ever.',
  },
  'col-3-15-17': {
    KJV: 'And let the peace of God rule in your hearts, to the which also ye are called in one body; and be ye thankful. ... And whatsoever ye do in word or deed, do all in the name of the Lord Jesus, giving thanks to God and the Father by him.',
  },
  'eph-5-19-20': {
    KJV: 'Speaking to yourselves in psalms and hymns and spiritual songs, singing and making melody in your heart to the Lord; Giving thanks always for all things unto God and the Father in the name of our Lord Jesus Christ.',
  },
  'heb-13-15': {
    KJV: 'By him therefore let us offer the sacrifice of praise to God continually, that is, the fruit of our lips giving thanks to his name.',
  },
  'ps-146-1-2': {
    KJV: 'Praise ye the LORD. Praise the LORD, O my soul. While I live will I praise the LORD: I will sing praises unto my God while I have any being.',
  },
  'ps-107-1': {
    KJV: 'O give thanks unto the LORD, for he is good: for his mercy endureth for ever.',
  },
  'ps-63-3-4': {
    KJV: 'Because thy lovingkindness is better than life, my lips shall praise thee. Thus will I bless thee while I live: I will lift up my hands in thy name.',
  },
  'ps-42-8': {
    KJV: 'Yet the LORD will command his lovingkindness in the daytime, and in the night his song shall be with me, and my prayer unto the God of my life.',
  },
  'ps-150-6': {
    KJV: 'Let every thing that hath breath praise the LORD. Praise ye the LORD.',
  },
  'ps-4-8': {
    KJV: 'I will both lay me down in peace, and sleep: for thou, LORD, only makest me dwell in safety.',
  },
  'isa-25-1': {
    KJV: 'O LORD, thou art my God; I will exalt thee, I will praise thy name; for thou hast done wonderful things; thy counsels of old are faithfulness and truth.',
  },
  'ps-95-1-2': {
    KJV: 'O come, let us sing unto the LORD: let us make a joyful noise to the rock of our salvation. Let us come before his presence with thanksgiving, and make a joyful noise unto him with psalms.',
  },
  'ps-9-7-8': {
    KJV: 'But the LORD shall endure for ever: he hath prepared his throne for judgment. And he shall judge the world in righteousness, he shall minister judgment to the people in uprightness.',
  },
  'ps-119-137': {
    KJV: 'Righteous art thou, O LORD, and upright are thy judgments.',
  },
  'ps-89-14': {
    KJV: 'Justice and judgment are the habitation of thy throne: mercy and truth shall go before thy face.',
  },
};

export function getVerseInVersion(
  verse: PraiseVerse,
  version: BibleVersion = 'WEB',
  esvPassages?: Record<string, string>,
): PraiseVerse {
  const catalogBase = verse.isCustom
    ? verse
    : (PRAISE_VERSES.find((v) => v.id === verse.id) ?? verse);
  const base = verse.isCustom
    ? verse
    : {
        ...catalogBase,
        prompt: verse.prompt,
        hasCustomPrompt: verse.hasCustomPrompt,
      };

  if (version === 'WEB') {
    return { ...base, version: 'WEB' };
  }
  if (
    version === 'ESV' ||
    version === 'NASB' ||
    version === 'NKJV' ||
    version === 'NIV'
  ) {
    const liveText = esvPassages?.[base.id]?.trim();
    if (liveText) {
      return { ...base, text: liveText, version };
    }
    // Never mislabel fallback public-domain text as a copyrighted translation while live text is unavailable
    return { ...base, version: 'WEB' };
  }
  if (base.isCustom) {
    return {
      ...base,
      text: base.kjvText?.trim() || base.text,
      version: 'KJV',
    };
  }
  const translated = VERSE_TRANSLATIONS[base.id]?.[version];
  return {
    ...base,
    text: translated ?? base.text,
    version,
  };
}

export function getPraiseVerses(
  version: BibleVersion = 'WEB',
  esvPassages?: Record<string, string>,
  sourceVerses: PraiseVerse[] = PRAISE_VERSES,
): PraiseVerse[] {
  return sourceVerses.map((v) => getVerseInVersion(v, version, esvPassages));
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getVerseForSlot(
  dateKey: string,
  slotIndex: number,
  totalSlots: number,
  cycleOffset = 0,
  version: BibleVersion = 'WEB',
  esvPassages?: Record<string, string>,
  sourceVerses?: PraiseVerse[],
): PraiseVerse {
  const library =
    sourceVerses && sourceVerses.length > 0 ? sourceVerses : PRAISE_VERSES;
  const ratio = totalSlots <= 1 ? 0.5 : slotIndex / (totalSlots - 1);
  const bucket: PraiseVerse['timeOfDay'] =
    ratio < 0.3 ? 'morning' : ratio < 0.72 ? 'midday' : 'evening';

  const candidates = library.filter(
    (v) => v.timeOfDay === bucket || v.timeOfDay === 'any',
  );
  const pool = candidates.length > 0 ? candidates : library;

  const seed = hashString(`${dateKey}:${slotIndex}`);
  const idx = (seed + cycleOffset) % pool.length;
  return getVerseInVersion(pool[idx], version, esvPassages);
}
