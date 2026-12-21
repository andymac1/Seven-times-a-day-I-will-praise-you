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
];

const VERSE_TRANSLATIONS: Record<
  string,
  Record<Exclude<BibleVersion, 'WEB' | 'ESV'>, string>
> = {
  'ps-119-164': {
    KJV: 'Seven times a day do I praise thee because of thy righteous judgments.',
    ASV: 'Seven times a day do I praise thee, Because of thy righteous ordinances.',
    BBE: 'Seven times a day do I give you praise, because of your upright decisions.',
  },
  'ps-113-3': {
    KJV: 'From the rising of the sun unto the going down of the same the LORD’s name is to be praised.',
    ASV: 'From the rising of the sun unto the going down of the same Jehovah’s name is to be praised.',
    BBE: 'From the coming up of the sun to its going down, the Lord’s name is to be praised.',
  },
  'lam-3-22-23': {
    KJV: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.',
    ASV: 'It is of Jehovah’s lovingkindnesses that we are not consumed, because his compassions fail not. They are new every morning; great is thy faithfulness.',
    BBE: 'It is through the Lord’s love that we have not come to destruction, because his mercies have no limit. They are new every morning; great is your good faith.',
  },
  'ps-92-1-2': {
    KJV: 'It is a good thing to give thanks unto the LORD, and to sing praises unto thy name, O most High: To shew forth thy lovingkindness in the morning, and thy faithfulness every night.',
    ASV: 'It is a good thing to give thanks unto Jehovah, And to sing praises unto thy name, O Most High; To show forth thy lovingkindness in the morning, And thy faithfulness every night.',
    BBE: 'It is a good thing to give praise to the Lord, and to make melody to your name, O Most High; To make clear your mercy in the morning, and your unchanging faith every night.',
  },
  'ps-118-24': {
    KJV: 'This is the day which the LORD hath made; we will rejoice and be glad in it.',
    ASV: 'This is the day which Jehovah hath made; We will rejoice and be glad in it.',
    BBE: 'This is the day which the Lord has made; we will be full of joy and delight in it.',
  },
  'ps-5-3': {
    KJV: 'My voice shalt thou hear in the morning, O LORD; in the morning will I direct my prayer unto thee, and will look up.',
    ASV: 'O Jehovah, in the morning shalt thou hear my voice; In the morning will I order my prayer unto thee, and will keep watch.',
    BBE: 'My voice will come to you in the morning, O Lord; in the morning will I send my prayer to you, and keep watch.',
  },
  'ps-143-8': {
    KJV: 'Cause me to hear thy lovingkindness in the morning; for in thee do I trust: cause me to know the way wherein I should walk; for I lift up my soul unto thee.',
    ASV: 'Cause me to hear of thy lovingkindness in the morning; for in thee do I trust: Cause me to know the way wherein I should walk; for I lift up my soul unto thee.',
    BBE: 'Let the story of your mercy come to me in the morning, for my hope is in you: give me knowledge of the way in which I am to go; for my soul is lifted up to you.',
  },
  'ps-103-1-2': {
    KJV: 'Bless the LORD, O my soul: and all that is within me, bless his holy name. Bless the LORD, O my soul, and forget not all his benefits.',
    ASV: 'Bless Jehovah, O my soul; And all that is within me, bless his holy name. Bless Jehovah, O my soul, And forget not all his benefits.',
    BBE: 'Give praise to the Lord, O my soul; let everything in me give praise to his holy name. Give praise to the Lord, O my soul; let not all his blessings go from your memory.',
  },
  'ps-145-2': {
    KJV: 'Every day will I bless thee; and I will praise thy name for ever and ever.',
    ASV: 'Every day will I bless thee; And I will praise thy name for ever and ever.',
    BBE: 'Every day will I give you blessing, praising your name for ever and ever.',
  },
  'ps-100-4-5': {
    KJV: 'Enter into his gates with thanksgiving, and into his courts with praise: be thankful unto him, and bless his name. For the LORD is good; his mercy is everlasting; and his truth endureth to all generations.',
    ASV: 'Enter into his gates with thanksgiving, And into his courts with praise: Give thanks unto him, and bless his name. For Jehovah is good; his lovingkindness endureth for ever, And his faithfulness unto all generations.',
    BBE: 'Come into his doors with joy, and into his house with praise; give him honour, blessing his name. For the Lord is good, and his mercy is never-ending; his faith is unchanging through all generations.',
  },
  'ps-34-1': {
    KJV: 'I will bless the LORD at all times: his praise shall continually be in my mouth.',
    ASV: 'I will bless Jehovah at all times: His praise shall continually be in my mouth.',
    BBE: 'I will be blessing the Lord at all times; his praise will be ever in my mouth.',
  },
  '1-thess-5-16-18': {
    KJV: 'Rejoice evermore. Pray without ceasing. In every thing give thanks: for this is the will of God in Christ Jesus concerning you.',
    ASV: 'Rejoice always; pray without ceasing; in everything give thanks: for this is the will of God in Christ Jesus to you-ward.',
    BBE: 'Have joy at all times. Keep on with your prayers. In everything give praise: for this is the purpose of God in Christ Jesus for you.',
  },
  'phil-4-4-7': {
    KJV: 'Rejoice in the Lord alway: and again I say, Rejoice. ... Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.',
    ASV: 'Rejoice in the Lord always: again I will say, Rejoice. ... In nothing be anxious; but in everything by prayer and supplication with thanksgiving let your requests be made known unto God.',
    BBE: 'Be glad in the Lord at all times: again I say, Be glad. ... Have no cares; but in everything with prayer and praise put your requests before God.',
  },
  'ps-28-7': {
    KJV: 'The LORD is my strength and my shield; my heart trusted in him, and I am helped: therefore my heart greatly rejoiceth; and with my song will I praise him.',
    ASV: 'Jehovah is my strength and my shield; My heart hath trusted in him, and I am helped: Therefore my heart greatly rejoiceth; And with my song will I praise him.',
    BBE: 'The Lord is my strength and my breastplate, my heart had faith in him and I am helped; for this cause my heart is full of rapture, and I will give him praise in my song.',
  },
  'ps-19-1': {
    KJV: 'The heavens declare the glory of God; and the firmament sheweth his handywork.',
    ASV: 'The heavens declare the glory of God; And the firmament showeth his handiwork.',
    BBE: 'The heavens are sounding the glory of God; the arch of the sky makes clear the work of his hands.',
  },
  'ps-139-14': {
    KJV: 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.',
    ASV: 'I will give thanks unto thee; for I am fearfully and wonderfully made: Wonderful are thy works; And that my soul knoweth right well.',
    BBE: 'I will give you praise, for I am strangely and delicately formed; your works are great wonders, and of this my soul is fully conscious.',
  },
  'ps-136-1': {
    KJV: 'O give thanks unto the LORD; for he is good: for his mercy endureth for ever.',
    ASV: 'Oh give thanks unto Jehovah; for he is good; For his lovingkindness endureth for ever.',
    BBE: 'O give praise to the Lord, for he is good: for his mercy is unchanging for ever.',
  },
  'col-3-15-17': {
    KJV: 'And let the peace of God rule in your hearts, to the which also ye are called in one body; and be ye thankful. ... And whatsoever ye do in word or deed, do all in the name of the Lord Jesus, giving thanks to God and the Father by him.',
    ASV: 'And let the peace of Christ rule in your hearts, to the which also ye were called in one body; and be ye thankful. ... And whatsoever ye do, in word or in deed, do all in the name of the Lord Jesus, giving thanks to God the Father through him.',
    BBE: 'And let the peace of Christ be ruling in your hearts, as it was the purpose of God for you to be one body; and give praise to God at all times. ... And whatever you do, in word or in act, do all in the name of the Lord Jesus, giving praise to God the Father through him.',
  },
  'eph-5-19-20': {
    KJV: 'Speaking to yourselves in psalms and hymns and spiritual songs, singing and making melody in your heart to the Lord; Giving thanks always for all things unto God and the Father in the name of our Lord Jesus Christ.',
    ASV: 'Speaking one to another in psalms and hymns and spiritual songs, singing and making melody with your heart to the Lord; giving thanks always for all things in the name of our Lord Jesus Christ to God, even the Father.',
    BBE: 'Joining with one another in holy songs of praise and of the Spirit, using your voice in songs and making melody in your heart to the Lord; Giving praise at all times for all things in the name of our Lord Jesus Christ, to God, even the Father.',
  },
  'heb-13-15': {
    KJV: 'By him therefore let us offer the sacrifice of praise to God continually, that is, the fruit of our lips giving thanks to his name.',
    ASV: 'Through him then let us offer up a sacrifice of praise to God continually, that is, the fruit of lips which make confession to his name.',
    BBE: 'Let us then make offerings of praise to God at all times through him, that is to say, the fruit of lips giving witness to his name.',
  },
  'ps-146-1-2': {
    KJV: 'Praise ye the LORD. Praise the LORD, O my soul. While I live will I praise the LORD: I will sing praises unto my God while I have any being.',
    ASV: 'Praise ye Jehovah. Praise Jehovah, O my soul. While I live will I praise Jehovah: I will sing praises unto my God while I have any being.',
    BBE: 'Let the Lord be praised. Give praise to the Lord, O my soul. While I have breath I will give praise to the Lord: I will make melody to my God while I have my being.',
  },
  'ps-107-1': {
    KJV: 'O give thanks unto the LORD, for he is good: for his mercy endureth for ever.',
    ASV: 'O give thanks unto Jehovah; For he is good; For his lovingkindness endureth for ever.',
    BBE: 'O give praise to the Lord, for he is good: for his mercy is unchanging for ever.',
  },
  'ps-63-3-4': {
    KJV: 'Because thy lovingkindness is better than life, my lips shall praise thee. Thus will I bless thee while I live: I will lift up my hands in thy name.',
    ASV: 'Because thy lovingkindness is better than life, My lips shall praise thee. So will I bless thee while I live: I will lift up my hands in thy name.',
    BBE: 'Because your mercy is better than life, my lips will give you praise. So will I go on blessing you all my life, lifting up my hands in your name.',
  },
  'ps-42-8': {
    KJV: 'Yet the LORD will command his lovingkindness in the daytime, and in the night his song shall be with me, and my prayer unto the God of my life.',
    ASV: 'Yet Jehovah will command his lovingkindness in the day-time; And in the night his song shall be with me, Even a prayer unto the God of my life.',
    BBE: 'But the Lord will send his mercy in the daytime, and in the night his song will be with me, a prayer to the God of my life.',
  },
  'ps-150-6': {
    KJV: 'Let every thing that hath breath praise the LORD. Praise ye the LORD.',
    ASV: 'Let everything that hath breath praise Jehovah. Praise ye Jehovah.',
    BBE: 'Let everything which has breath give praise to the Lord. Let the Lord be praised.',
  },
  'ps-4-8': {
    KJV: 'I will both lay me down in peace, and sleep: for thou, LORD, only makest me dwell in safety.',
    ASV: 'In peace will I both lay me down and sleep; For thou, Jehovah, alone makest me dwell in safety.',
    BBE: 'I will take my rest on my bed in peace, because you only, Lord, keep me safe.',
  },
  'isa-25-1': {
    KJV: 'O LORD, thou art my God; I will exalt thee, I will praise thy name; for thou hast done wonderful things; thy counsels of old are faithfulness and truth.',
    ASV: 'O Jehovah, thou art my God; I will exalt thee, I will praise thy name; for thou hast done wonderful things, even counsels of old, in faithfulness and truth.',
    BBE: 'O Lord, you are my God; I will give praise to you, I will give honour to your name; for you have done great acts of power; your purposes in the past have been made true and certain in effect.',
  },
  'ps-95-1-2': {
    KJV: 'O come, let us sing unto the LORD: let us make a joyful noise to the rock of our salvation. Let us come before his presence with thanksgiving, and make a joyful noise unto him with psalms.',
    ASV: 'Oh come, let us sing unto Jehovah; Let us make a joyful noise to the rock of our salvation. Let us come before his presence with thanksgiving; Let us make a joyful noise unto him with psalms.',
    BBE: 'O come, let us make songs to the Lord; sending up glad voices to the Rock of our salvation. Let us come before his face with praises; and make melody with holy songs.',
  },
};

export function getVerseInVersion(
  verse: PraiseVerse,
  version: BibleVersion = 'WEB',
  esvPassages?: Record<string, string>,
): PraiseVerse {
  const base = PRAISE_VERSES.find((v) => v.id === verse.id) ?? verse;
  if (version === 'WEB') {
    return { ...base, version: 'WEB' };
  }
  if (version === 'ESV') {
    const liveText = esvPassages?.[base.id]?.trim();
    if (liveText) {
      return { ...base, text: liveText, version: 'ESV' };
    }
    // Never mislabel fallback public-domain text as ESV® while live text is unavailable
    return { ...base, version: 'WEB' };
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
): PraiseVerse[] {
  return PRAISE_VERSES.map((v) => getVerseInVersion(v, version, esvPassages));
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
): PraiseVerse {
  const ratio = totalSlots <= 1 ? 0.5 : slotIndex / (totalSlots - 1);
  const bucket: PraiseVerse['timeOfDay'] =
    ratio < 0.3 ? 'morning' : ratio < 0.72 ? 'midday' : 'evening';

  const candidates = PRAISE_VERSES.filter(
    (v) => v.timeOfDay === bucket || v.timeOfDay === 'any',
  );
  const pool = candidates.length > 0 ? candidates : PRAISE_VERSES;

  const seed = hashString(`${dateKey}:${slotIndex}`);
  const idx = (seed + cycleOffset) % pool.length;
  return getVerseInVersion(pool[idx], version, esvPassages);
}
