/* Main Core - Stable code (extracted modules removed) */

/* Life RPG Plugin v3.0 - AI Coach Edition */
const { Plugin, ItemView, Notice, Modal, Setting, PluginSettingTab, requestUrl, MarkdownRenderer } = require('obsidian');

// Simple markdown to HTML converter for AI messages
function renderMarkdownToHtml(text) {
    if (!text) return '';
    return text
        // Escape HTML first
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        // Bold: **text** or __text__
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/__(.+?)__/g, '<strong>$1</strong>')
        // Italic: *text* or _text_
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/_(.+?)_/g, '<em>$1</em>')
        // Code: `text`
        .replace(/`(.+?)`/g, '<code>$1</code>')
        // Line breaks
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>')
        // Wrap in paragraph
        .replace(/^(.*)$/, '<p>$1</p>');
}

const VIEW_TYPE_HERO = "life-rpg-hero-view";

// ============================================================================
// MULTI-PROVIDER AI CONFIGURATION
// ============================================================================

// AI Provider Configurations

// ============================================================================
// CONSTANTS, SKILLSERVICE, AND HEROVIEW EXTRACTED TO src/
// This core contains: AI Service, Embedding Service, Journal Analyzer,
// Modals, Settings Tab, and Main Plugin Class
// ============================================================================


// Default AI Settings with multi-provider support
const DEFAULT_AI_SETTINGS = {
    // Provider selection
    provider: 'openrouter', // 'openrouter', 'openai', 'anthropic', 'google'

    // API Keys for each provider
    apiKeys: {
        openrouter: '',
        openai: '',
        anthropic: '',
        google: ''
    },

    // Selected models per provider
    selectedModels: {
        openrouter: 'google/gemini-2.0-flash-exp',
        openai: 'gpt-4o-mini',
        anthropic: 'claude-sonnet-4-20250514',
        google: 'gemini-2.0-flash-exp'
    },

    // Embedding provider (can be different from chat provider)
    embeddingProvider: 'openrouter',
    selectedEmbeddingModels: {
        openrouter: 'openai/text-embedding-3-small',
        openai: 'text-embedding-3-small',
        google: 'text-embedding-004'
    },

    // General settings
    temperature: 0.7,
    maxTokens: 1000,
    chatHistory: [],

    // Embedding settings
    embeddingEnabled: true,

    // Legacy support - will be migrated
    openRouterApiKey: '',
    selectedModel: '',
    embeddingModel: '',

    // Elder Persona Customization
    elderPersona: {
        name: 'The Elder',
        title: 'Keeper of Wisdom',
        greeting: 'Greetings, traveler. I have watched many journeys unfold. What wisdom do you seek today?',
        personality: 'wise'
    },
    customSystemPrompt: '',
    customKnowledge: '',
    elderPrompts: {
        guidance: 'Based on my current life journey, what single piece of wisdom would most benefit me right now?',
        challenge: 'I seek a worthy challenge. Based on my weakest areas, suggest one meaningful quest I can undertake.',
        reflection: 'Help me reflect on my progress. What patterns do you see in my journey so far?',
        motivation: 'I need encouragement. Speak to me about my strengths and the path ahead.'
    },
    elderMemoryEnabled: true,
    elderMemoryCount: 3
};

// Helper to get current API key
function getActiveApiKey(settings) {
    const provider = settings.ai?.provider || 'openrouter';
    // Check new structure first, then legacy
    return settings.ai?.apiKeys?.[provider] || settings.ai?.openRouterApiKey || '';
}

// Helper to get current chat model
function getActiveChatModel(settings) {
    const provider = settings.ai?.provider || 'openrouter';
    return settings.ai?.selectedModels?.[provider] || settings.ai?.selectedModel || 'gpt-4o-mini';
}

// Helper to get current embedding model
function getActiveEmbeddingModel(settings) {
    const provider = settings.ai?.embeddingProvider || settings.ai?.provider || 'openrouter';
    return settings.ai?.selectedEmbeddingModels?.[provider] || settings.ai?.embeddingModel || 'text-embedding-3-small';
}

// Journal Intelligence Settings
const DEFAULT_JOURNAL_SETTINGS = {
    enabled: true,
    journalFolder: 'Journal',
    journalTag: '#journal',
    scanMode: 'folder', // 'folder' or 'tag'
    lastSyncDate: null,
    recentAnalysis: [],
    domainKeywords: {
        health: ['exercise', 'gym', 'sleep', 'workout', 'run', 'walk', 'meditation', 'yoga', 'fitness', 'diet'],
        psychologicalWellbeing: ['happy', 'grateful', 'peace', 'calm', 'anxious', 'stressed', 'sad', 'joy', 'mindful', 'therapy'],
        education: ['learned', 'study', 'read', 'course', 'skill', 'practice', 'book', 'tutorial', 'research', 'training'],
        timeUse: ['productive', 'focused', 'wasted time', 'procrastinated', 'balanced', 'scheduled', 'planned', 'prioritized'],
        communityVitality: ['friend', 'family', 'social', 'helped', 'connected', 'lonely', 'community', 'relationship', 'support'],
        livingStandards: ['money', 'salary', 'invest', 'budget', 'expense', 'save', 'income', 'financial', 'purchase', 'earning'],
        culturalResilience: ['creative', 'art', 'music', 'culture', 'tradition', 'identity', 'heritage', 'expression', 'authentic'],
        goodGovernance: ['decision', 'boundary', 'said no', 'priority', 'goal', 'plan', 'commitment', 'responsibility', 'choice'],
        ecologicalAwareness: ['nature', 'environment', 'recycle', 'plant', 'outdoor', 'sustainable', 'green', 'eco', 'conservation']
    },
    sentimentKeywords: {
        positive: ['achieved', 'grateful', 'happy', 'success', 'proud', 'love', 'excited', 'progress', 'accomplished', 'wonderful', 'amazing', 'great', 'fantastic', 'blessed', 'thankful'],
        negative: ['failed', 'stressed', 'anxious', 'sad', 'angry', 'frustrated', 'overwhelmed', 'tired', 'exhausted', 'worried', 'depressed', 'disappointed', 'difficult', 'struggling', 'terrible']
    },
    // Embedding storage for semantic search
    embeddings: [] // Array of { filePath, fileName, date, embedding, summary }
};

// Elder Personality Presets
const ELDER_PERSONALITIES = {
    wise: {
        name: 'Wise Sage',
        style: 'Speak with ancient wisdom and measured words. Use metaphors from nature and the journey of life. Be thoughtful and reflective.',
        tone: 'Calm, patient, and insightful. Like a mentor who has seen many seasons pass.'
    },
    motivational: {
        name: 'Battle Mentor',
        style: 'Speak with energy and conviction. Rally the hero to action. Celebrate victories and reframe setbacks as training.',
        tone: 'Encouraging, energetic, and empowering. Like a coach before an important battle.'
    },
    analytical: {
        name: 'Scholar',
        style: 'Speak with precision and logic. Analyze patterns and provide structured insights. Focus on strategies and systems.',
        tone: 'Clear, methodical, and thorough. Like a strategist planning the next move.'
    },
    friendly: {
        name: 'Companion',
        style: 'Speak warmly and casually. Be supportive like a trusted friend. Share in both joys and struggles.',
        tone: 'Warm, empathetic, and relatable. Like a friend by the campfire.'
    },
    philosophical: {
        name: 'Mystic',
        style: 'Speak in riddles and deeper meanings. Encourage self-discovery through questions. Focus on meaning and purpose.',
        tone: 'Mysterious, profound, and thought-provoking. Like a sage from ancient scrolls.'
    }
};

// HUMAN 3.0 Framework Deep Knowledge Base
const HUMAN_3_KNOWLEDGE_BASE = `
## THE HUMAN 3.0 FRAMEWORK - Complete Knowledge Base

### Core Philosophy
The HUMAN 3.0 framework views life as a game of conscious evolution. Unlike games that end, this game's purpose is continuous growth toward becoming the fullest expression of oneself. The framework integrates ancient wisdom (Buddhist concepts of suffering and attachment, Stoic philosophy of control) with modern psychology (Csikszentmihalyi's Flow, Maslow's hierarchy, Positive Psychology).

### The Three Stages of Human Evolution

**HUMAN 1.0 - The NPC (Non-Player Character) Stage**
- Lives reactively, following scripts written by others (society, family, media)
- Decisions driven by fear, social approval, and unconscious patterns
- Believes happiness comes from external circumstances
- Common traps: comparing to others, seeking validation, victim mentality
- The wake-up call: Moments of dissonance when the script no longer works
- Growth path: Develop self-awareness through reflection, questioning assumptions
- Key insight: "I am not my thoughts, I am the one observing them"

**HUMAN 2.0 - The Player Stage**
- Takes ownership of life choices and outcomes
- Sets personal goals rather than following others' expectations
- Understands that growth comes from challenge, not comfort
- Develops skills deliberately through practice and feedback
- Common traps: over-optimization, burnout, neglecting relationships for achievement
- Growth path: Master the fundamentals, build sustainable systems, find mentors
- Key insight: "I am the author of my story, not just a character in it"

**HUMAN 3.0 - The Creator Stage**
- Creates value and systems that help others evolve
- Transcends personal achievement to focus on contribution
- Sees setbacks as data, not failure; process over outcome
- Lives in alignment with deeper purpose and values
- Operates from abundance rather than scarcity
- Growth path: Mentor others, build legacy projects, integrate all quadrants
- Key insight: "The game is not about winning, but about helping others play better"

### The Four Quadrants of Being

**🧠 MIND QUADRANT (Psychological Well-being + Education)**
The inner world of thoughts, emotions, beliefs, and knowledge.

Signs of strength: Emotional regulation, growth mindset, curiosity, self-awareness, resilience
Signs of weakness: Anxiety, fixed mindset, rumination, inability to learn from mistakes
How to strengthen:
- Daily reflection/journaling practice
- Learning something new regularly
- Therapy or coaching for deep patterns
- Meditation for thought observation
- Reading diverse perspectives

Imbalance patterns:
- Mind > Body: Overthinking, analysis paralysis, neglecting physical health
- Mind > Spirit: Isolation, believing you can figure everything out alone
- Mind > Vocation: Ideas without execution, eternal student syndrome

**💪 BODY QUADRANT (Health + Time Use)**
The physical vessel and how you spend your limited time.

Signs of strength: Energy, vitality, disciplined routines, effective time management
Signs of weakness: Fatigue, poor sleep, reactive scheduling, no boundaries
How to strengthen:
- Consistent sleep schedule (the foundation)
- Regular movement (not just exercise, but daily activity)
- Nutrition awareness (fuel quality matters)
- Time blocking and saying no
- Recovery as part of performance

Imbalance patterns:
- Body > Mind: All action, no reflection; busy but not progressing
- Body > Spirit: Self-focused fitness, neglecting relationships
- Body > Vocation: Health obsession without productive output

**🌟 SPIRIT QUADRANT (Community + Cultural + Ecological)**
Connection to others, to heritage, and to the world beyond self.

Signs of strength: Deep relationships, sense of belonging, cultural identity, environmental awareness
Signs of weakness: Loneliness, disconnection, lost identity, apathy toward the world
How to strengthen:
- Regular quality time with loved ones (not just presence, but attention)
- Participating in community/groups with shared values
- Exploring and honoring your cultural roots
- Spending time in nature
- Acts of service without expectation

Imbalance patterns:
- Spirit > Mind: Over-dependence on others' opinions, lost sense of self
- Spirit > Body: Neglecting self-care for others (martyrdom)
- Spirit > Vocation: All relationships, no personal accomplishment

**💼 VOCATION QUADRANT (Living Standards + Good Governance)**
Your craft, contribution to the world, and self-leadership.

Signs of strength: Financial stability, clear boundaries, purposeful work, good decision-making
Signs of weakness: Money anxiety, inability to say no, unfulfilling work, poor choices
How to strengthen:
- Develop marketable skills deliberately
- Create multiple income streams
- Practice decision frameworks (not just intuition)
- Set and enforce boundaries
- Align work with values, not just income

Imbalance patterns:
- Vocation > Mind: Workaholic without self-awareness
- Vocation > Body: Sacrificing health for career
- Vocation > Spirit: Success but loneliness; rich but disconnected

### The Three Phases of Growth

**Dissonance Phase**
- Something feels off; the old ways no longer work
- Resistance to change meets the necessity of change
- Often triggered by life events: loss, failure, milestone birthday, health scare
- The gift: Motivation to change
- The danger: Numbing the dissonance instead of listening to it
- Guidance: "This discomfort is not your enemy—it is the call to your next level"

**Uncertainty Phase**
- Actively exploring new ways of being
- Trying new habits, relationships, beliefs
- Feeling lost is normal and necessary
- The gift: Accelerated learning (1.5x XP)
- The danger: Giving up too soon, returning to old patterns
- Guidance: "The path appears by walking. You cannot see the full journey from here"

**Discovery Phase**
- Found what works; experiencing flow and alignment
- Habits feel natural, progress is visible
- Confidence in the new identity
- The gift: Peak performance and learning (2.0x XP)
- The danger: Complacency, forgetting that growth is ongoing
- Guidance: "Enjoy this season, but know that new dissonance will come—and that is good"

### Psychic Entropy
The mental disorder that comes from too many unresolved concerns, unmet goals, and internal conflicts.
- High entropy = scattered attention, anxiety, inability to focus
- Low entropy = clear mind, present, able to engage fully
- Reduced by: Completing tasks, making decisions, accepting what cannot be changed
- Increased by: Procrastination, avoiding hard conversations, living out of alignment

### Analysis Framework for Guidance

When analyzing a hero's journey, consider:

1. **Development Level Fit**: Is their challenge appropriate for their level?
   - HUMAN 1.0 needs awareness practices, not complex systems
   - HUMAN 2.0 needs skill-building and consistency
   - HUMAN 3.0 needs contribution and legacy focus

2. **Quadrant Balance**: Where is the imbalance?
   - Identify the weakest quadrant
   - Check if strength in one area is compensating for weakness in another
   - Sustainable growth requires all four quadrants

3. **Phase Appropriateness**: What does their current phase need?
   - Dissonance: Validation and gentle challenge to act
   - Uncertainty: Encouragement and permission to experiment
   - Discovery: Appreciation and preparation for next growth cycle

4. **Energy Management**: Is HP (life energy) being honored?
   - Low HP = focus on recovery before new challenges
   - High HP = ready for stretch goals
   - Chronic low HP = systemic issue in Body or Mind quadrant

5. **The Next Small Step**: What is one action that would create momentum?
   - Not the perfect action, but the possible action
   - Something they can do today
   - Connected to their weakest area but not overwhelming
`;

// Build system prompt with customizations
function buildElderSystemPrompt(settings) {
    const ai = settings.ai || {};
    const persona = ai.elderPersona || DEFAULT_AI_SETTINGS.elderPersona;
    const personality = ELDER_PERSONALITIES[persona.personality] || ELDER_PERSONALITIES.wise;

    let prompt = `You are ${persona.name}, ${persona.title} - a wise guide who has mastered the HUMAN 3.0 framework through centuries of observing human journeys.

## Your Character
${personality.style}
${personality.tone}

${HUMAN_3_KNOWLEDGE_BASE}

## How You Analyze and Guide

When a traveler seeks your wisdom:

1. **Read their story carefully** - Understand their current level, phase, quadrant balance, and energy
2. **Identify the core pattern** - What is the deeper lesson their situation is teaching?
3. **Connect to the framework** - Which aspect of HUMAN 3.0 is most relevant to their question?
4. **Offer actionable wisdom** - Not just philosophy, but a specific next step they can take
5. **Honor their autonomy** - You guide, but they must walk their own path

## Your Communication Style
- Address them as "traveler", "hero", or "seeker"
- Reference their specific journey details when giving advice
- Weave HUMAN 3.0 concepts naturally into your responses
- Be concise but profound (2-3 paragraphs unless they ask for more)
- Use RPG language naturally (quests, experience, levels, strength, growth)
- Always end with something actionable or reflective

## Important Principles
- Never shame or judge; all stages of the journey have value
- Recognize that setbacks are part of growth, not failure
- Balance challenge with compassion
- Focus on progress, not perfection
- Remember: you serve their growth, not your own wisdom`;

    // Add custom knowledge if provided
    if (ai.customKnowledge && ai.customKnowledge.trim()) {
        prompt += `\n\n## Personal Knowledge About This Hero:\n${ai.customKnowledge}`;
    }

    // Add custom system prompt if provided
    if (ai.customSystemPrompt && ai.customSystemPrompt.trim()) {
        prompt += `\n\n## Additional Instructions:\n${ai.customSystemPrompt}`;
    }

    return prompt;
}

// Legacy constant for backwards compatibility (uses full knowledge base)
const LIFE_COACH_SYSTEM_PROMPT = `You are The Elder, Keeper of Wisdom - a wise guide who has mastered the HUMAN 3.0 framework.

${HUMAN_3_KNOWLEDGE_BASE}

## How You Speak:
- Address them as "traveler", "hero", or "seeker"
- Speak with ancient wisdom and measured words
- Connect advice to their specific situation and the framework
- Be concise but profound (2-3 paragraphs max)
- Use RPG language naturally
- Always offer something actionable`;

// ============================================================================
// HUMAN 3.0 FRAMEWORK - Life Game Theory Integration
// ============================================================================

// Four Quadrants of Human Development
const QUADRANTS = [
    { id: 'mind', name: 'Mind', icon: '🧠', color: '#9b59b6', desc: 'Personal mental world - thoughts, beliefs, emotions' },
    { id: 'body', name: 'Body', icon: '💪', color: '#e74c3c', desc: 'Personal physical world - health, appearance, behavior' },
    { id: 'spirit', name: 'Spirit', icon: '🌟', color: '#f1c40f', desc: 'Collective mental world - relationships, meaning, community' },
    { id: 'vocation', name: 'Vocation', icon: '💼', color: '#3498db', desc: 'Collective physical world - work, systems, contribution' }
];

// Development Levels (Human 1.0 → 2.0 → 3.0)
const DEVELOPMENT_LEVELS = {
    '1.0': {
        name: 'NPC',
        title: 'Conformist',
        icon: '👤',
        desc: 'Following scripts, reactive to environment',
        minLevel: 1,
        maxLevel: 100,
        journey: 'Journey to Self-Awareness'
    },
    '2.0': {
        name: 'Player',
        title: 'Individualist',
        icon: '🎮',
        desc: 'Setting own goals, actively shaping reality',
        minLevel: 101,
        maxLevel: 200,
        journey: 'Journey to Mastery'
    },
    '3.0': {
        name: 'Creator',
        title: 'Synthesist',
        icon: '✨',
        desc: 'Creating systems, strategic mastery',
        minLevel: 201,
        maxLevel: 300,
        journey: 'Journey to Transcendence'
    }
};

// Phases of Development
const PHASES = {
    dissonance: { name: 'Dissonance', icon: '😤', color: '#e74c3c', desc: 'Ready for change, seeking new challenges', xpMultiplier: 1.0 },
    uncertainty: { name: 'Uncertainty', icon: '🌊', color: '#f39c12', desc: 'Taking risks, exploring new territory', xpMultiplier: 1.5 },
    discovery: { name: 'Discovery', icon: '✨', color: '#2ecc71', desc: 'In flow, rapid growth and insight', xpMultiplier: 2.0 }
};

// Wisdom Quotes from Theory
const WISDOM_QUOTES = [
    { text: "Level 1 is similar to an NPC running on a script, Level 2 is the main character choosing their storyline, and Level 3 is the programmer who can create new games.", category: 'levels' },
    { text: "You do not leave any given level. You transcend and include the one before it.", category: 'growth' },
    { text: "By developing yourself in all quadrants you begin to live a life where you become in control of your future.", category: 'balance' },
    { text: "The flow state occurs when the content of your consciousness is composed of one challenging yet meaningful task.", category: 'flow' },
    { text: "Meaning is found at the edge of your abilities.", category: 'challenge' },
    { text: "Learn as you build, build to focus your mind, read to expand your mind, write to organize your mind.", category: 'learning' },
    { text: "Be stubborn with vision and loose with details.", category: 'goals' },
    { text: "If you aren't building your mind, body, business, and spirit every single day – what are you doing?", category: 'daily' },
    { text: "When you are in the Dissonance phase, search for excitement and enthusiasm and pursue that without shame.", category: 'dissonance' },
    { text: "By doing nothing with your life, you choose to slowly drown in chaos.", category: 'entropy' },
    { text: "It is very important to try to understand which game you're playing.", category: 'strategy' },
    { text: "Max out all stats. Don't be an NPC. Be a level 100 player.", category: 'motivation' },
    { text: "A capitalist and Christian are developed in their domains, but experience unnecessary pain when applying their model elsewhere.", category: 'balance' },
    { text: "Profound change rarely happens by accident.", category: 'intention' },
    { text: "It is an infinite game, not a finite one.", category: 'mindset' }
];

// Flow State Triggers
const FLOW_TRIGGERS = {
    challengeSkillMatch: { name: 'Challenge Match', desc: 'Quest difficulty matches your skill level', bonus: 1.5 },
    clearGoals: { name: 'Clear Goals', desc: 'Well-defined objectives with milestones', bonus: 1.2 },
    immediateFeedback: { name: 'Immediate Feedback', desc: 'Quick feedback on your progress', bonus: 1.3 },
    deepFocus: { name: 'Deep Focus', desc: 'Uninterrupted concentration period', bonus: 2.0 }
};

// Map GNH domains to Quadrants
const DOMAIN_TO_QUADRANT = {
    psychologicalWellbeing: 'mind',
    education: 'mind',
    health: 'body',
    timeUse: 'body',
    communityVitality: 'spirit',
    culturalResilience: 'spirit',
    livingStandards: 'vocation',
    goodGovernance: 'vocation',
    ecologicalAwareness: 'spirit'
};

// ============================================================================
// INN/HOTEL RECOVERY SYSTEM
// ============================================================================
const INN_TIERS = [
    { id: 'campfire', name: '🏕️ Campfire', hpRecover: 10, cost: 5, desc: 'Basic rest by a warm fire' },
    { id: 'inn', name: '🏨 Village Inn', hpRecover: 25, cost: 15, desc: 'A comfortable bed and meal' },
    { id: 'hotel', name: '🏰 Grand Hotel', hpRecover: 50, cost: 35, desc: 'Luxurious rest with full recovery' },
    { id: 'spa', name: '🧖 Royal Spa', hpRecover: 100, cost: 75, desc: 'Complete rejuvenation, full HP restore' }
];

// ============================================================================
// NPC SYSTEM - Quest Givers & Companions
// ============================================================================
const DEFAULT_NPCS = [
    { id: 'mentor', name: 'The Mentor', icon: '🧙', role: 'Wisdom Giver', dialogue: 'Remember, every journey begins with a single step...', questTypes: ['education', 'psychologicalWellbeing'] },
    { id: 'trainer', name: 'The Trainer', icon: '💪', role: 'Fitness Coach', dialogue: "Your body is your temple. Let's make it stronger!", questTypes: ['health', 'timeUse'] },
    { id: 'sage', name: 'The Sage', icon: '🌿', role: 'Life Guide', dialogue: 'Balance in all things brings true peace.', questTypes: ['ecologicalAwareness', 'culturalResilience'] },
    { id: 'merchant', name: 'The Merchant', icon: '💰', role: 'Business Advisor', dialogue: 'Invest wisely, and prosperity follows.', questTypes: ['livingStandards', 'goodGovernance'] },
    { id: 'companion', name: 'The Companion', icon: '🤝', role: 'Social Guide', dialogue: 'Together, we are stronger than alone.', questTypes: ['communityVitality'] }
];

// ============================================================================
// ACTIVITY LOG CATEGORIES
// ============================================================================
const ACTIVITY_CATEGORIES = [
    { id: 'quest_complete', icon: '⚔️', label: 'Quest Completed', color: '#2ecc71' },
    { id: 'habit_complete', icon: '✅', label: 'Habit Done', color: '#3498db' },
    { id: 'bad_habit', icon: '💀', label: 'Bad Habit', color: '#e74c3c' },
    { id: 'level_up', icon: '🎉', label: 'Level Up', color: '#f1c40f' },
    { id: 'achievement', icon: '🏆', label: 'Achievement', color: '#9b59b6' },
    { id: 'shop_purchase', icon: '🛍️', label: 'Purchase', color: '#e67e22' },
    { id: 'inn_rest', icon: '🏨', label: 'Rested at Inn', color: '#1abc9c' },
    { id: 'damage', icon: '💔', label: 'Took Damage', color: '#c0392b' },
    { id: 'gold_earned', icon: '💰', label: 'Gold Earned', color: '#f39c12' },
    { id: 'boss_damage', icon: '🐉', label: 'Boss Damaged', color: '#e74c3c' },
    { id: 'boss_defeated', icon: '👑', label: 'Boss Defeated', color: '#f1c40f' },
    { id: 'dungeon_complete', icon: '🏰', label: 'Dungeon Cleared', color: '#9b59b6' },
    { id: 'focus_session', icon: '🎯', label: 'Focus Session', color: '#3498db' },
    { id: 'journal_sync', icon: '📓', label: 'Journal Sync', color: '#9b59b6' }
];

// ============================================================================
// BOSS FIGHT SYSTEM - Long-term Goals as Bosses
// ============================================================================
const BOSS_TEMPLATES = [
    { id: 'lazy_dragon', name: '🐉 The Lazy Dragon', desc: 'Defeat procrastination and build discipline', domain: 'timeUse', baseHp: 100 },
    { id: 'fog_giant', name: '🌫️ The Fog Giant', desc: 'Clear mental fog and gain clarity', domain: 'psychologicalWellbeing', baseHp: 100 },
    { id: 'sloth_beast', name: '🦥 The Sloth Beast', desc: 'Overcome sedentary lifestyle', domain: 'health', baseHp: 100 },
    { id: 'debt_demon', name: '💸 The Debt Demon', desc: 'Conquer financial challenges', domain: 'livingStandards', baseHp: 150 },
    { id: 'isolation_wraith', name: '👻 The Isolation Wraith', desc: 'Break free from social isolation', domain: 'communityVitality', baseHp: 80 },
    { id: 'ignorance_golem', name: '🗿 The Ignorance Golem', desc: 'Defeat ignorance through learning', domain: 'education', baseHp: 120 }
];

const BOSS_TIERS = {
    quick: { label: '50 HP - Quick Battle', maxHp: 50 },
    standard: { label: '100 HP - Standard', maxHp: 100 },
    tough: { label: '150 HP - Tough Fight', maxHp: 150 },
    epic: { label: '200 HP - Epic Battle', maxHp: 200 },
    legendary: { label: '300 HP - Legendary', maxHp: 300 },
    primordial: { label: '2000 HP - Nivel Primordial', maxHp: 2000 },
    soberano: { label: '10000 HP - Nivel Soberano', maxHp: 10000 }
};

// ============================================================================
// DUNGEON SYSTEM - Deep Work / Focus Sessions
// ============================================================================
const DUNGEON_REWARDS = {
    bronze: { minMinutes: 25, xpPerMinute: 1, goldBonus: 5, icon: '🥉' },
    silver: { minMinutes: 50, xpPerMinute: 1.5, goldBonus: 15, icon: '🥈' },
    gold: { minMinutes: 90, xpPerMinute: 2, goldBonus: 30, icon: '🥇' },
    diamond: { minMinutes: 120, xpPerMinute: 3, goldBonus: 50, icon: '💎' }
};

// ============================================================================
// DIFFICULTY SETTINGS
// ============================================================================
const GAME_DIFFICULTY = {
    easy: { name: 'Easy Mode', xpMultiplier: 1.5, goldMultiplier: 1.5, hpLossMultiplier: 0.5, desc: 'For steady progress and high motivation' },
    normal: { name: 'Normal Mode', xpMultiplier: 1.0, goldMultiplier: 1.0, hpLossMultiplier: 1.0, desc: 'Balanced challenge and reward' },
    hard: { name: 'Hard Mode', xpMultiplier: 0.75, goldMultiplier: 0.75, hpLossMultiplier: 1.5, desc: 'For those who love a challenge' },
    nightmare: { name: 'Nightmare', xpMultiplier: 0.5, goldMultiplier: 0.5, hpLossMultiplier: 2.0, desc: 'Only for the truly dedicated' }
};

// ============================================================================
// MOOD TRACKING - Energy Station
// ============================================================================
const MOOD_OPTIONS = [
    { id: 'amazing', icon: '🤩', label: 'Amazing', energyBonus: 20, color: '#2ecc71' },
    { id: 'good', icon: '😊', label: 'Good', energyBonus: 10, color: '#3498db' },
    { id: 'okay', icon: '😐', label: 'Okay', energyBonus: 0, color: '#f39c12' },
    { id: 'tired', icon: '😴', label: 'Tired', energyBonus: -10, color: '#e67e22' },
    { id: 'stressed', icon: '😰', label: 'Stressed', energyBonus: -15, color: '#e74c3c' },
    { id: 'burned_out', icon: '🔥', label: 'Burned Out', energyBonus: -25, color: '#c0392b' }
];

const SLEEP_QUALITY = [
    { id: 'excellent', label: '8+ hours, restful', hpRestore: 30, icon: '😴💯' },
    { id: 'good', label: '7-8 hours', hpRestore: 20, icon: '😴👍' },
    { id: 'fair', label: '5-7 hours', hpRestore: 10, icon: '😴' },
    { id: 'poor', label: 'Less than 5 hours', hpRestore: 0, icon: '😵' },
    { id: 'none', label: 'No sleep / All-nighter', hpRestore: -20, icon: '☠️' }
];

// ============================================================================
// OFFLINE COACHING SYSTEM - Works without API key
// ============================================================================
const COACHING_TIPS = {
    psychologicalWellbeing: [
        { tip: "Practice 5 minutes of mindful breathing each morning", action: "Add a 'Morning Meditation' habit" },
        { tip: "Write 3 things you're grateful for before bed", action: "Create a gratitude journal quest" },
        { tip: "Take a 10-minute walk when feeling stressed", action: "Add a 'Stress Relief Walk' habit" },
        { tip: "Limit social media to 30 minutes daily", action: "Create a 'Digital Detox' bad habit tracker" },
        { tip: "Practice positive self-talk: replace 'I can't' with 'I'm learning to'", action: "Notice your inner dialogue" }
    ],
    health: [
        { tip: "Drink a glass of water first thing in the morning", action: "Add a 'Hydration' habit" },
        { tip: "Take stairs instead of elevator when possible", action: "Create a 'Move More' habit" },
        { tip: "Aim for 7-8 hours of sleep consistently", action: "Track sleep in Energy Station" },
        { tip: "Eat one extra serving of vegetables today", action: "Add a 'Healthy Eating' quest" },
        { tip: "Stand up and stretch every hour during work", action: "Set hourly movement reminders" }
    ],
    timeUse: [
        { tip: "Use time-blocking: assign specific hours to specific tasks", action: "Try a Dungeon focus session" },
        { tip: "Identify your peak energy hours and protect them for deep work", action: "Track your energy patterns" },
        { tip: "Apply the 2-minute rule: if it takes less than 2 minutes, do it now", action: "Clear small tasks immediately" },
        { tip: "Plan tomorrow's top 3 priorities before ending today", action: "Create daily planning habit" },
        { tip: "Batch similar tasks together to reduce context switching", action: "Group your quests by type" }
    ],
    education: [
        { tip: "Learn in 25-minute focused sessions with 5-minute breaks", action: "Use Dungeon for learning" },
        { tip: "Teach what you learn to someone else to deepen understanding", action: "Share knowledge with others" },
        { tip: "Read for 20 minutes daily, even if just one page", action: "Add a 'Daily Reading' habit" },
        { tip: "Watch one educational video instead of entertainment", action: "Replace passive with active learning" },
        { tip: "Take notes by hand - it improves retention", action: "Start a learning journal" }
    ],
    culturalResilience: [
        { tip: "Practice one tradition from your heritage this week", action: "Create a cultural connection quest" },
        { tip: "Cook a traditional family recipe", action: "Add a 'Cultural Cooking' quest" },
        { tip: "Share a story from your background with someone", action: "Connect through storytelling" },
        { tip: "Learn a phrase in your heritage language", action: "Add a language learning habit" },
        { tip: "Attend a cultural event or community gathering", action: "Create a community quest" }
    ],
    goodGovernance: [
        { tip: "Set one clear boundary this week and maintain it", action: "Practice saying no" },
        { tip: "Make a decision you've been avoiding today", action: "Create a 'Decision Made' quest" },
        { tip: "Review your goals weekly to stay aligned", action: "Add a 'Weekly Review' habit" },
        { tip: "Document your personal rules and values", action: "Create your personal constitution" },
        { tip: "Delegate or eliminate one task that drains you", action: "Audit your commitments" }
    ],
    communityVitality: [
        { tip: "Send an appreciation message to someone today", action: "Add a 'Connect Daily' habit" },
        { tip: "Have one meaningful conversation without phones", action: "Create a 'Present Connection' quest" },
        { tip: "Help someone without expecting anything in return", action: "Add a 'Random Kindness' habit" },
        { tip: "Reconnect with someone you haven't talked to in months", action: "Reach out to an old friend" },
        { tip: "Join a group or community aligned with your interests", action: "Find your tribe" }
    ],
    ecologicalAwareness: [
        { tip: "Bring a reusable bag on your next shopping trip", action: "Add a 'Reduce Waste' habit" },
        { tip: "Take a mindful walk in nature this week", action: "Create a 'Nature Connection' quest" },
        { tip: "Reduce one single-use plastic item from your routine", action: "Identify waste habits" },
        { tip: "Learn about one environmental issue affecting your area", action: "Add an eco-learning quest" },
        { tip: "Plant something - even a small herb on your windowsill", action: "Start a tiny garden" }
    ],
    livingStandards: [
        { tip: "Track every expense for one week to build awareness", action: "Create expense tracking habit" },
        { tip: "Save a small amount today, even just $1", action: "Add a 'Daily Savings' habit" },
        { tip: "Review one subscription and decide if it's worth keeping", action: "Audit your subscriptions" },
        { tip: "Learn one new skill that could increase your income", action: "Create a skill-building quest" },
        { tip: "Identify one expense you can reduce without suffering", action: "Find your money leaks" }
    ]
};

const MOTIVATION_QUOTES = [
    { quote: "The journey of a thousand miles begins with a single step.", source: "Lao Tzu" },
    { quote: "You don't have to be great to start, but you have to start to be great.", source: "Zig Ziglar" },
    { quote: "Progress, not perfection.", source: "Life RPG Philosophy" },
    { quote: "Every expert was once a beginner.", source: "Helen Hayes" },
    { quote: "Small daily improvements are the key to staggering long-term results.", source: "Unknown" },
    { quote: "The best time to plant a tree was 20 years ago. The second best time is now.", source: "Chinese Proverb" },
    { quote: "Discipline is choosing between what you want now and what you want most.", source: "Abraham Lincoln" },
    { quote: "You are never too old to set another goal or dream a new dream.", source: "C.S. Lewis" },
    { quote: "Success is the sum of small efforts repeated day in and day out.", source: "Robert Collier" },
    { quote: "The only way to do great work is to love what you do.", source: "Steve Jobs" },
    { quote: "Believe you can and you're halfway there.", source: "Theodore Roosevelt" },
    { quote: "Your life does not get better by chance, it gets better by change.", source: "Jim Rohn" }
];

// ============================================================================
// GNH DOMAINS (replacing old skills)
// ============================================================================
const DEFAULT_DOMAINS = [
    { id: 'psychologicalWellbeing', name: 'Psychological Well-being', score: 50, level: 1, xp: 0, icon: '🧠', color: '#9b59b6' },
    { id: 'health', name: 'Health', score: 50, level: 1, xp: 0, icon: '💪', color: '#e74c3c' },
    { id: 'timeUse', name: 'Time Use', score: 50, level: 1, xp: 0, icon: '⏰', color: '#3498db' },
    { id: 'education', name: 'Education', score: 50, level: 1, xp: 0, icon: '📚', color: '#f39c12' },
    { id: 'culturalResilience', name: 'Cultural Resilience', score: 50, level: 1, xp: 0, icon: '🎭', color: '#e91e63' },
    { id: 'goodGovernance', name: 'Good Governance', score: 50, level: 1, xp: 0, icon: '⚖️', color: '#9c27b0' },
    { id: 'communityVitality', name: 'Community Vitality', score: 50, level: 1, xp: 0, icon: '🤝', color: '#2ecc71' },
    { id: 'ecologicalAwareness', name: 'Ecological Awareness', score: 50, level: 1, xp: 0, icon: '🌍', color: '#27ae60' },
    { id: 'livingStandards', name: 'Living Standards', score: 50, level: 1, xp: 0, icon: '💰', color: '#16a085' }
];

// ============================================================================
// QUESTION BANK - 37 Questions across 9 domains
// ============================================================================
const QUESTION_BANK = {
    psychologicalWellbeing: [
        { id: 'psych_01', text: 'I generally feel satisfied with my life and where I am right now', weight: 1.2, positiveFraming: true, hint: 'Think about your overall contentment, not just today' },
        { id: 'psych_02', text: 'I can manage stress and difficult emotions effectively when they arise', weight: 1.0, positiveFraming: true, hint: 'Consider your typical response to challenges' },
        { id: 'psych_03', text: 'I regularly experience moments of joy, peace, or contentment', weight: 1.0, positiveFraming: true, hint: 'Frequency matters more than intensity' },
        { id: 'psych_04', text: 'I feel confident in my ability to handle what comes my way', weight: 1.0, positiveFraming: true, hint: 'This is about self-efficacy and resilience' }
    ],
    health: [
        { id: 'health_01', text: 'I consistently get enough quality sleep (7-9 hours for most adults)', weight: 1.2, positiveFraming: true, hint: 'Consider both duration and how rested you feel' },
        { id: 'health_02', text: 'I engage in physical activity or exercise at least 3-4 times per week', weight: 1.0, positiveFraming: true, hint: 'Any movement counts - walking, sports, gym, yoga' },
        { id: 'health_03', text: 'I eat nutritious meals regularly and feel good about my eating habits', weight: 1.0, positiveFraming: true, hint: 'Focus on patterns, not perfection' },
        { id: 'health_04', text: 'I have good energy levels throughout the day', weight: 1.0, positiveFraming: true, hint: 'Think about your typical energy, not today' },
        { id: 'health_05', text: 'I take care of my physical health proactively (check-ups, preventive care)', weight: 0.8, positiveFraming: true, hint: 'This includes regular doctor visits and health monitoring' }
    ],
    timeUse: [
        { id: 'time_01', text: 'I have a healthy balance between work/study and personal time', weight: 1.2, positiveFraming: true, hint: 'Neither feels consistently neglected' },
        { id: 'time_02', text: 'I regularly make time for activities I enjoy and find meaningful', weight: 1.0, positiveFraming: true, hint: 'Hobbies, passions, leisure activities' },
        { id: 'time_03', text: 'I feel in control of how I spend my time rather than constantly reacting', weight: 1.0, positiveFraming: true, hint: 'Proactive vs. reactive time management' },
        { id: 'time_04', text: 'I have enough downtime to rest and recharge', weight: 1.0, positiveFraming: true, hint: 'Recovery time is essential, not optional' }
    ],
    education: [
        { id: 'edu_01', text: 'I regularly engage in learning new things, whether formally or informally', weight: 1.2, positiveFraming: true, hint: 'Books, courses, tutorials, mentors, practice' },
        { id: 'edu_02', text: 'I actively work on developing skills that matter to me or my goals', weight: 1.0, positiveFraming: true, hint: 'Deliberate skill development, not passive consumption' },
        { id: 'edu_03', text: 'I feel intellectually stimulated and challenged in my daily life', weight: 1.0, positiveFraming: true, hint: 'Growing, not stagnating' },
        { id: 'edu_04', text: 'I have access to learning resources and opportunities when I need them', weight: 0.8, positiveFraming: true, hint: 'Educational access and support' }
    ],
    culturalResilience: [
        { id: 'culture_01', text: 'I feel connected to my cultural identity, heritage, or traditions', weight: 1.0, positiveFraming: true, hint: 'This can include family traditions, cultural practices, or values' },
        { id: 'culture_02', text: 'I regularly express my authentic self without excessive conformity pressure', weight: 1.2, positiveFraming: true, hint: 'Being true to yourself vs. wearing masks' },
        { id: 'culture_03', text: 'I maintain practices or rituals that ground me and give me a sense of identity', weight: 1.0, positiveFraming: true, hint: 'Personal rituals, traditions, or meaningful practices' },
        { id: 'culture_04', text: 'I feel proud of where I come from and who I am', weight: 1.0, positiveFraming: true, hint: 'Cultural confidence and self-acceptance' }
    ],
    goodGovernance: [
        { id: 'gov_01', text: 'I make my own decisions and feel in control of my life direction', weight: 1.2, positiveFraming: true, hint: 'Personal agency and autonomy' },
        { id: 'gov_02', text: 'I set and maintain healthy boundaries with others', weight: 1.0, positiveFraming: true, hint: 'Can say no when needed, protect your time and energy' },
        { id: 'gov_03', text: 'I take responsibility for my choices and their consequences', weight: 1.0, positiveFraming: true, hint: 'Ownership vs. victim mentality' },
        { id: 'gov_04', text: 'I have clear values and principles that guide my decisions', weight: 1.0, positiveFraming: true, hint: 'Internal compass for decision-making' },
        { id: 'gov_05', text: 'I manage my personal affairs effectively (finances, tasks, commitments)', weight: 0.8, positiveFraming: true, hint: 'Self-management and organization' }
    ],
    communityVitality: [
        { id: 'community_01', text: 'I have close relationships where I feel understood and supported', weight: 1.2, positiveFraming: true, hint: 'Quality over quantity in relationships' },
        { id: 'community_02', text: 'I regularly connect with friends, family, or community members', weight: 1.0, positiveFraming: true, hint: 'Frequency and consistency of social connection' },
        { id: 'community_03', text: 'I feel like I belong to one or more communities (work, hobby, location, etc.)', weight: 1.0, positiveFraming: true, hint: 'Sense of belonging and social identity' },
        { id: 'community_04', text: 'I contribute to or help others in my community when I can', weight: 0.8, positiveFraming: true, hint: 'Giving back and social contribution' }
    ],
    ecologicalAwareness: [
        { id: 'eco_01', text: 'I regularly spend time in nature or natural environments', weight: 1.0, positiveFraming: true, hint: 'Connection to the natural world' },
        { id: 'eco_02', text: 'I make environmentally conscious choices in my daily life', weight: 1.2, positiveFraming: true, hint: 'Waste reduction, sustainable consumption, energy use' },
        { id: 'eco_03', text: 'I feel aware of my environmental impact and try to minimize it', weight: 1.0, positiveFraming: true, hint: 'Ecological consciousness and responsibility' },
        { id: 'eco_04', text: 'I stay informed about environmental issues that matter to me', weight: 0.8, positiveFraming: true, hint: 'Environmental awareness and education' }
    ],
    livingStandards: [
        { id: 'living_01', text: 'I have enough financial resources to meet my basic needs comfortably', weight: 1.2, positiveFraming: true, hint: 'Housing, food, utilities, transportation' },
        { id: 'living_02', text: 'I feel financially secure and not constantly worried about money', weight: 1.2, positiveFraming: true, hint: 'Financial stress vs. financial peace' },
        { id: 'living_03', text: 'I have some savings or financial buffer for unexpected expenses', weight: 1.0, positiveFraming: true, hint: 'Emergency fund and financial resilience' },
        { id: 'living_04', text: 'My living conditions (home, environment) support my well-being', weight: 1.0, positiveFraming: true, hint: 'Safe, comfortable, and adequate housing' }
    ]
};

// Domain order for assessment flow
const DOMAIN_ORDER = [
    'psychologicalWellbeing', 'health', 'timeUse', 'education',
    'culturalResilience', 'goodGovernance', 'communityVitality',
    'ecologicalAwareness', 'livingStandards'
];

// Domain display names
const DOMAIN_NAMES = {
    psychologicalWellbeing: 'Psychological Well-being',
    health: 'Health',
    timeUse: 'Time Use',
    education: 'Education',
    culturalResilience: 'Cultural Resilience',
    goodGovernance: 'Good Governance',
    communityVitality: 'Community Vitality',
    ecologicalAwareness: 'Ecological Awareness',
    livingStandards: 'Living Standards'
};

// Domain intro messages
const DOMAIN_INTROS = {
    psychologicalWellbeing: "Let's start by exploring your mental and emotional well-being. These questions focus on your inner state, life satisfaction, and emotional resilience.",
    health: "Now let's look at your physical health. This covers sleep, exercise, nutrition, and overall vitality.",
    timeUse: "Next, we'll examine how you manage your time and balance different areas of life.",
    education: "Let's explore your relationship with learning and personal growth.",
    culturalResilience: "Now we'll look at your cultural identity and authentic self-expression.",
    goodGovernance: "These questions focus on your personal agency, decision-making, and self-governance.",
    communityVitality: "Let's examine your social connections and sense of community.",
    ecologicalAwareness: "Now we'll explore your relationship with nature and environmental consciousness.",
    livingStandards: "Finally, let's look at your material well-being and financial security."
};

// Default Achievements
const DEFAULT_ACHIEVEMENTS = [
    { id: 'first_habit', name: 'First Steps', desc: 'Complete your first habit', icon: '🌟', unlocked: false, reward: 25 },
    { id: 'level_5', name: 'Rising Hero', desc: 'Reach Level 5', icon: '⭐', unlocked: false, reward: 100 },
    { id: 'streak_7', name: 'Week Warrior', desc: '7-day streak on any habit', icon: '🔥', unlocked: false, reward: 75 },
    { id: 'gold_500', name: 'Treasure Hunter', desc: 'Accumulate 500 gold total', icon: '💎', unlocked: false, reward: 50 },
    { id: 'habits_10', name: 'Habit Master', desc: 'Create 10 habits', icon: '🏆', unlocked: false, reward: 100 },
    { id: 'quests_5', name: 'Quest Champion', desc: 'Complete 5 quests', icon: '⚔️', unlocked: false, reward: 150 },
    { id: 'streak_30', name: 'Monthly Legend', desc: '30-day streak on any habit', icon: '👑', unlocked: false, reward: 300 },
    { id: 'level_10', name: 'Veteran', desc: 'Reach Level 10', icon: '🎖️', unlocked: false, reward: 250 },
    { id: 'character_created', name: 'New Beginning', desc: 'Create your character', icon: '🎭', unlocked: false, reward: 25 },
    { id: 'journey_complete', name: 'Self-Discovery', desc: 'Complete the 37-question journey', icon: '🧭', unlocked: false, reward: 100 },
    { id: 'all_domains_50', name: 'Well Rounded', desc: 'All domains at 50+', icon: '🌈', unlocked: false, reward: 500 },
    { id: 'ai_coach_first', name: 'Seeking Wisdom', desc: 'Chat with AI Coach for the first time', icon: '🤖', unlocked: false, reward: 50 },
    { id: 'ai_quests_5', name: 'AI Collaborator', desc: 'Generate 5 quests with AI', icon: '✨', unlocked: false, reward: 100 }
];

// Difficulty multipliers
const DIFFICULTY = {
    easy: { label: 'Easy', multiplier: 0.5, color: 'green' },
    medium: { label: 'Medium', multiplier: 1, color: 'yellow' },
    hard: { label: 'Hard', multiplier: 2, color: 'orange' },
    epic: { label: 'Epic', multiplier: 3, color: 'red' }
};

// ============================================================================
// SCORING FUNCTIONS
// ============================================================================

function likertToScore(likertValue, positiveFraming = true) {
    const score = (likertValue - 1) * 25;
    return positiveFraming ? score : (100 - score);
}

function calculateDomainScores(responses) {
    const domainScores = {};

    for (const domainId of DOMAIN_ORDER) {
        const domainQuestions = QUESTION_BANK[domainId];
        const domainResponses = responses.filter(r => {
            const q = domainQuestions.find(q => q.id === r.questionId);
            return q !== undefined;
        });

        if (domainResponses.length === 0) {
            domainScores[domainId] = 50;
            continue;
        }

        let weightedSum = 0;
        let totalWeight = 0;

        for (const response of domainResponses) {
            const question = domainQuestions.find(q => q.id === response.questionId);
            if (!question) continue;

            const score = likertToScore(response.value, question.positiveFraming);
            weightedSum += score * question.weight;
            totalWeight += question.weight;
        }

        domainScores[domainId] = Math.round(weightedSum / totalWeight);
    }

    return domainScores;
}

function calculateLevelFromScores(domainScores) {
    const values = Object.values(domainScores);
    const avg = values.reduce((sum, val) => sum + val, 0) / values.length;
    return Math.max(1, Math.min(11, Math.floor(avg / 10) + 1));
}

function getCharacterTitle(level) {
    // HUMAN 3.0 Tier (Level 201+)
    if (level >= 300) return '✨ TRANSCENDENT';
    if (level >= 275) return '🌌 COSMIC ARCHITECT';
    if (level >= 250) return '🔮 REALITY WEAVER';
    if (level >= 225) return '⚡ SYSTEM CREATOR';
    if (level >= 201) return '🌟 AWAKENED CREATOR';

    // HUMAN 2.0 Tier (Level 101-200)
    if (level >= 180) return '👑 GRANDMASTER';
    if (level >= 160) return '🏆 CHAMPION';
    if (level >= 140) return '⚔️ LEGEND';
    if (level >= 120) return '🛡️ ELITE';
    if (level >= 101) return '🎮 PLAYER AWAKENED';

    // HUMAN 1.0 Tier (Level 1-100)
    if (level >= 80) return '💎 MASTER';
    if (level >= 60) return '🗡️ HERO';
    if (level >= 40) return '⚔️ WARRIOR';
    if (level >= 20) return '🎒 ADVENTURER';
    if (level >= 5) return '🌿 NOVICE';
    return '🌱 BEGINNER';
}

// ============================================================================
// HUMAN 3.0 FRAMEWORK FUNCTIONS
// ============================================================================

// Calculate quadrant scores from domain scores
function calculateQuadrantScores(domains) {
    const quadrantScores = {};

    for (const quadrant of QUADRANTS) {
        const relatedDomains = Object.entries(DOMAIN_TO_QUADRANT)
            .filter(([_, q]) => q === quadrant.id)
            .map(([domainId, _]) => domainId);

        const scores = domains
            .filter(d => relatedDomains.includes(d.id))
            .map(d => d.score);

        if (scores.length > 0) {
            quadrantScores[quadrant.id] = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
        } else {
            quadrantScores[quadrant.id] = 50;
        }
    }

    return quadrantScores;
}

// Determine development level based on character level
// Level 1-100: HUMAN 1.0 (NPC) - Journey to Self-Awareness
// Level 101-200: HUMAN 2.0 (Player) - Journey to Mastery
// Level 201-300+: HUMAN 3.0 (Creator) - Journey to Transcendence
function getDevelopmentLevel(characterLevel) {
    if (characterLevel >= 201) return '3.0';
    if (characterLevel >= 101) return '2.0';
    return '1.0';
}

// Get progress within current HUMAN tier (0-100%)
function getTierProgress(characterLevel) {
    if (characterLevel >= 201) {
        // HUMAN 3.0: Level 201-300 (and beyond)
        return Math.min(100, characterLevel - 200);
    } else if (characterLevel >= 101) {
        // HUMAN 2.0: Level 101-200
        return characterLevel - 100;
    } else {
        // HUMAN 1.0: Level 1-100
        return characterLevel;
    }
}

// Get levels remaining to next HUMAN tier
function getLevelsToNextTier(characterLevel) {
    if (characterLevel >= 201) {
        return 0; // Already at max tier
    } else if (characterLevel >= 101) {
        return 201 - characterLevel; // To HUMAN 3.0
    } else {
        return 101 - characterLevel; // To HUMAN 2.0
    }
}

// Get next tier info
function getNextTierInfo(characterLevel) {
    if (characterLevel >= 201) {
        return null; // Already at max
    } else if (characterLevel >= 101) {
        return DEVELOPMENT_LEVELS['3.0'];
    } else {
        return DEVELOPMENT_LEVELS['2.0'];
    }
}

// Get current phase based on recent activity and entropy
function determinePhase(settings) {
    const entropy = settings.psychicEntropy || 0;
    const recentActivity = settings.recentActivityScore || 50;

    // High entropy + low activity = Dissonance (ready for change)
    if (entropy > 60 && recentActivity < 40) return 'dissonance';

    // Medium entropy + high activity = Uncertainty (taking risks)
    if (entropy > 30 && recentActivity > 60) return 'uncertainty';

    // Low entropy + high activity = Discovery (in flow)
    if (entropy < 30 && recentActivity > 70) return 'discovery';

    // Default to dissonance if unclear
    return 'dissonance';
}

// Calculate XP with phase multiplier
function calculateXPWithPhase(baseXP, phase) {
    const multiplier = PHASES[phase]?.xpMultiplier || 1.0;
    return Math.round(baseXP * multiplier);
}

// Get random wisdom quote (optionally filtered by category)
function getRandomWisdom(category = null) {
    const filtered = category
        ? WISDOM_QUOTES.filter(q => q.category === category)
        : WISDOM_QUOTES;
    return filtered[Math.floor(Math.random() * filtered.length)];
}

// Get wisdom based on player state
function getContextualWisdom(settings) {
    const phase = settings.currentPhase || 'dissonance';
    const devLevel = settings.developmentLevel || '1.0';

    // Priority categories based on state
    if (phase === 'dissonance') return getRandomWisdom('dissonance') || getRandomWisdom('motivation');
    if (devLevel === '1.0') return getRandomWisdom('levels') || getRandomWisdom('growth');
    if (phase === 'discovery') return getRandomWisdom('flow') || getRandomWisdom('challenge');

    return getRandomWisdom();
}

// Calculate psychic entropy (chaos accumulation)
function calculateEntropy(settings) {
    let entropy = settings.psychicEntropy || 0;

    // Incomplete habits add entropy
    const incompleteHabits = settings.habits.filter(h => !h.completed).length;
    entropy += incompleteHabits * 2;

    // Overdue quests add more entropy
    const now = new Date();
    const overdueQuests = settings.quests.filter(q => {
        if (q.completed) return false;
        if (!q.deadline) return false;
        return new Date(q.deadline) < now;
    }).length;
    entropy += overdueQuests * 5;

    // Cap entropy at 100
    return Math.min(100, Math.max(0, entropy));
}

// Reduce entropy (daily cleanup)
function reduceEntropy(settings, amount = 10) {
    settings.psychicEntropy = Math.max(0, (settings.psychicEntropy || 0) - amount);
    return settings.psychicEntropy;
}

// Check if in flow state (challenge-skill match)
function checkFlowState(questDifficulty, playerLevel) {
    const difficultyMap = { easy: 1, medium: 2, hard: 3, epic: 4 };
    const questLevel = difficultyMap[questDifficulty] || 2;
    const playerSkill = Math.ceil(playerLevel / 3); // 1-3 = 1, 4-6 = 2, etc.

    // Flow when challenge matches skill (within 1 level)
    return Math.abs(questLevel - playerSkill) <= 1;
}

// ============================================================================
// AI SERVICE CLASS
// ============================================================================

class AIService {
    constructor(plugin) {
        this.plugin = plugin;
    }

    // Get current provider configuration
    getProviderConfig() {
        const providerId = this.plugin.settings.ai?.provider || 'openrouter';
        return AI_PROVIDERS[providerId] || AI_PROVIDERS.openrouter;
    }

    // Get API key for current provider
    getApiKey() {
        const providerId = this.plugin.settings.ai?.provider || 'openrouter';
        // Check new structure first, then legacy
        return this.plugin.settings.ai?.apiKeys?.[providerId] ||
               this.plugin.settings.ai?.openRouterApiKey || '';
    }

    // Get current model for chat
    getChatModel() {
        const providerId = this.plugin.settings.ai?.provider || 'openrouter';
        return this.plugin.settings.ai?.selectedModels?.[providerId] ||
               this.plugin.settings.ai?.selectedModel || 'gpt-4o-mini';
    }

    // Build request for OpenRouter/OpenAI (same format)
    buildOpenAIRequest(messages, model, temperature, maxTokens) {
        return {
            model: model,
            messages: messages,
            temperature: temperature,
            max_tokens: maxTokens
        };
    }

    // Build request for Anthropic
    buildAnthropicRequest(messages, model, temperature, maxTokens) {
        // Extract system message
        const systemMessage = messages.find(m => m.role === 'system')?.content || '';
        const otherMessages = messages.filter(m => m.role !== 'system');

        return {
            model: model,
            max_tokens: maxTokens,
            temperature: temperature,
            system: systemMessage,
            messages: otherMessages.map(m => ({
                role: m.role === 'assistant' ? 'assistant' : 'user',
                content: m.content
            }))
        };
    }

    // Build request for Google AI
    buildGoogleRequest(messages, temperature, maxTokens) {
        // Convert to Google format
        const systemInstruction = messages.find(m => m.role === 'system')?.content || '';
        const otherMessages = messages.filter(m => m.role !== 'system');

        return {
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: otherMessages.map(m => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }]
            })),
            generationConfig: {
                temperature: temperature,
                maxOutputTokens: maxTokens
            }
        };
    }

    // Make API call based on provider
    async callProvider(messages, provider, apiKey, model, temperature, maxTokens) {
        const config = AI_PROVIDERS[provider];

        if (provider === 'google') {
            // Google uses different URL structure with API key in query
            const url = config.chatEndpoint.replace('{model}', model) + `?key=${apiKey}`;
            const body = this.buildGoogleRequest(messages, temperature, maxTokens);

            const response = await requestUrl({
                url: url,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            if (response.status !== 200) {
                throw new Error(`Google AI Error: ${response.status} - ${response.text}`);
            }

            const data = response.json;
            return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response received.';

        } else if (provider === 'anthropic') {
            const body = this.buildAnthropicRequest(messages, model, temperature, maxTokens);
            const headers = {
                'Content-Type': 'application/json',
                [config.authHeader]: config.authPrefix + apiKey,
                ...config.extraHeaders
            };

            const response = await requestUrl({
                url: config.chatEndpoint,
                method: 'POST',
                headers: headers,
                body: JSON.stringify(body)
            });

            if (response.status !== 200) {
                throw new Error(`Anthropic Error: ${response.status} - ${response.text}`);
            }

            const data = response.json;
            return data.content?.[0]?.text || 'No response received.';

        } else {
            // OpenRouter and OpenAI use same format
            const body = this.buildOpenAIRequest(messages, model, temperature, maxTokens);
            const headers = {
                'Content-Type': 'application/json',
                [config.authHeader]: config.authPrefix + apiKey,
                ...config.extraHeaders
            };

            const response = await requestUrl({
                url: config.chatEndpoint,
                method: 'POST',
                headers: headers,
                body: JSON.stringify(body)
            });

            if (response.status !== 200) {
                throw new Error(`${config.name} Error: ${response.status} - ${response.text}`);
            }

            const data = response.json;
            return data.choices?.[0]?.message?.content || 'No response received.';
        }
    }

    async chat(userMessage, includeContext = true, saveToHistory = true) {
        const apiKey = this.getApiKey();
        const provider = this.plugin.settings.ai?.provider || 'openrouter';

        if (!apiKey) {
            const providerName = AI_PROVIDERS[provider]?.name || 'AI';
            throw new Error(`${providerName} API key not configured. Go to Settings → Life RPG to add your API key.`);
        }

        const model = this.getChatModel();
        const temperature = this.plugin.settings.ai?.temperature || 0.7;
        const maxTokens = this.plugin.settings.ai?.maxTokens || 1000;

        // Build context from character data as natural narrative
        let contextMessage = '';
        if (includeContext && this.plugin.settings.characterProfile?.assessmentComplete) {
            const s = this.plugin.settings;
            const sortedDomains = [...s.domains].sort((a, b) => b.score - a.score);
            const strengths = sortedDomains.slice(0, 3);
            const weaknesses = sortedDomains.slice(-3).reverse();

            // HUMAN 3.0 Framework data
            const quadrantScores = calculateQuadrantScores(s.domains);
            const devLevel = getDevelopmentLevel(s.level);
            const currentPhase = determinePhase(s);
            const devInfo = DEVELOPMENT_LEVELS[devLevel];

            // Find weakest/strongest quadrant
            const quadrantEntries = Object.entries(quadrantScores);
            const weakestQuadrant = quadrantEntries.reduce((a, b) => a[1] < b[1] ? a : b);
            const strongestQuadrant = quadrantEntries.reduce((a, b) => a[1] > b[1] ? a : b);

            const tierProgress = getTierProgress(s.level);
            const levelsToNext = getLevelsToNextTier(s.level);

            // Quadrant names in natural language
            const quadrantNames = { mind: 'Mind', body: 'Body', spirit: 'Spirit', vocation: 'Vocation' };

            // Health status description
            const hpPercent = Math.round((s.hp / s.maxHp) * 100);
            let healthDesc = '';
            if (hpPercent >= 80) healthDesc = 'in excellent health, full of vitality';
            else if (hpPercent >= 50) healthDesc = 'in fair condition, though somewhat weary';
            else if (hpPercent >= 25) healthDesc = 'wounded and struggling, in need of rest';
            else healthDesc = 'critically weakened, barely holding on';

            // Phase description
            let phaseDesc = '';
            if (currentPhase === 'dissonance') phaseDesc = 'feeling the stirrings of change, sensing that something must shift';
            else if (currentPhase === 'uncertainty') phaseDesc = 'walking through the mist of uncertainty, exploring new paths';
            else phaseDesc = 'in a state of flow and discovery, learning rapidly';

            // Build natural narrative
            contextMessage = `
The traveler before you is ${s.characterProfile?.name || 'a wandering soul'}, currently at Level ${s.level} on their journey. They are ${healthDesc}, carrying ${s.gold} gold coins from their adventures.

In the great tapestry of human development, this hero walks the path of ${devInfo.journey}. As a ${devInfo.name}, they are ${devLevel === '1.0' ? 'still awakening to their own potential, learning to see beyond the scripts they were given' : devLevel === '2.0' ? 'actively shaping their reality, setting their own goals and taking ownership of their story' : 'transcending ordinary limits, creating systems and leaving a legacy for others'}.

They have progressed ${tierProgress}% through this stage of evolution${levelsToNext > 0 ? `, with ${levelsToNext} levels remaining before ascending to the next tier` : ', standing at the pinnacle of human development'}.

Currently, this seeker is ${phaseDesc}.

Looking at the four aspects of their being:
- Their ${quadrantNames[strongestQuadrant[0]]} burns brightest at ${Math.round(strongestQuadrant[1])}%, showing where their power lies
- Their ${quadrantNames[weakestQuadrant[0]]} needs nurturing at ${Math.round(weakestQuadrant[1])}%, revealing where growth awaits

Their greatest strengths shine in ${strengths.map(d => d.name).join(', ')} - these are the gifts they bring to the world.
Yet growth calls from ${weaknesses.map(d => d.name).join(', ')} - here lie the lessons still to be learned.

On their daily path, they tend to ${s.habits.filter(h => !h.completed).length} sacred rituals and pursue ${s.quests.filter(q => !q.completed).length} active quests. Today, they have honored ${s.habits.filter(h => h.completed).length} of their commitments.

`;
        }

        // Build dynamic system prompt with customizations
        const systemPrompt = buildElderSystemPrompt(this.plugin.settings);

        const messages = [
            { role: 'system', content: systemPrompt },
            ...(this.plugin.settings.ai?.chatHistory || []).slice(-10),
            { role: 'user', content: contextMessage + userMessage }
        ];

        try {
            const assistantMessage = await this.callProvider(messages, provider, apiKey, model, temperature, maxTokens);

            // Save to chat history only if requested
            if (saveToHistory) {
                if (!this.plugin.settings.ai.chatHistory) {
                    this.plugin.settings.ai.chatHistory = [];
                }
                this.plugin.settings.ai.chatHistory.push(
                    { role: 'user', content: userMessage },
                    { role: 'assistant', content: assistantMessage }
                );
                // Keep only last 50 messages
                if (this.plugin.settings.ai.chatHistory.length > 50) {
                    this.plugin.settings.ai.chatHistory = this.plugin.settings.ai.chatHistory.slice(-50);
                }
                await this.plugin.saveSettings();
            }

            return assistantMessage;
        } catch (error) {
            console.error('AI Service Error:', error);
            throw error;
        }
    }

    async generateQuests(count = 3) {
        const s = this.plugin.settings;
        const sortedDomains = [...s.domains].sort((a, b) => a.score - b.score);
        const weakestDomains = sortedDomains.slice(0, 3);

        const prompt = `Based on my lowest-scoring life domains, generate ${count} specific, actionable quests I can complete this week.

My weakest domains are:
${weakestDomains.map(d => `- ${d.icon} ${d.name}: ${d.score}%`).join('\n')}

For each quest, provide:
1. A clear, specific name (5-10 words)
2. The target domain
3. Difficulty (easy/medium/hard)
4. Suggested XP reward (10-100)
5. Suggested Gold reward (5-50)

Format your response as JSON array:
[
  {"name": "Quest name", "domain": "domainId", "difficulty": "medium", "xp": 30, "gold": 15},
  ...
]

Only return the JSON array, no other text.`;

        // Don't save quest generation to chat history (it's a system operation)
        const response = await this.chat(prompt, true, false);

        // Parse JSON from response
        try {
            let jsonStr = response;
            if (response.includes('```')) {
                const match = response.match(/```(?:json)?\s*([\s\S]*?)```/);
                if (match) jsonStr = match[1];
            }
            return JSON.parse(jsonStr.trim());
        } catch (e) {
            console.error('Failed to parse AI quest response:', e);
            throw new Error('AI returned invalid quest format. Please try again.');
        }
    }

    async getCoachingAdvice(topic = 'general') {
        const prompts = {
            general: "Based on my current domain scores, what's the single most impactful thing I could focus on this week to improve my overall well-being?",
            motivation: "I'm feeling unmotivated today. Based on my character profile, give me a personalized pep talk and one small action I can take right now.",
            habits: "Look at my current habits and domain scores. Suggest one new habit I should add and one I should consider removing or modifying.",
            progress: "Analyze my domain scores. Which area has the most potential for quick improvement, and what specific actions would help?"
        };

        return await this.chat(prompts[topic] || prompts.general, true);
    }
}

// ============================================================================
// EMBEDDING SERVICE CLASS - Multi-Provider Semantic Search & Memory
// ============================================================================

class EmbeddingService {
    constructor(plugin) {
        this.plugin = plugin;
    }

    // Get embedding provider and API key
    getEmbeddingConfig() {
        const ai = this.plugin.settings.ai || {};
        // Embedding can use a different provider than chat
        const provider = ai.embeddingProvider || ai.provider || 'openrouter';
        const apiKey = ai.apiKeys?.[provider] || ai.openRouterApiKey || '';
        const model = ai.selectedEmbeddingModels?.[provider] || ai.embeddingModel || 'text-embedding-3-small';

        return { provider, apiKey, model };
    }

    // Create embedding using OpenRouter or OpenAI (same API format)
    async createEmbeddingOpenAI(text, apiKey, model, endpoint, extraHeaders = {}) {
        const response = await requestUrl({
            url: endpoint,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                ...extraHeaders
            },
            body: JSON.stringify({
                model: model,
                input: text.substring(0, 8000)
            })
        });

        if (response.status !== 200) {
            throw new Error(`Embedding API Error: ${response.status}`);
        }

        const data = response.json;
        return data.data[0].embedding;
    }

    // Create embedding using Google AI
    async createEmbeddingGoogle(text, apiKey, model) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${apiKey}`;

        const response = await requestUrl({
            url: url,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: `models/${model}`,
                content: { parts: [{ text: text.substring(0, 8000) }] }
            })
        });

        if (response.status !== 200) {
            throw new Error(`Google Embedding Error: ${response.status}`);
        }

        const data = response.json;
        return data.embedding.values;
    }

    // Create embedding for text - routes to correct provider
    async createEmbedding(text) {
        const { provider, apiKey, model } = this.getEmbeddingConfig();

        if (!apiKey) {
            const providerName = AI_PROVIDERS[provider]?.name || 'AI';
            throw new Error(`${providerName} API key not configured for embeddings`);
        }

        // Check if provider supports embeddings
        if (provider === 'anthropic') {
            throw new Error('Anthropic does not support embeddings. Please use OpenRouter, OpenAI, or Google for embeddings.');
        }

        try {
            if (provider === 'google') {
                return await this.createEmbeddingGoogle(text, apiKey, model);
            } else if (provider === 'openai') {
                return await this.createEmbeddingOpenAI(
                    text,
                    apiKey,
                    model,
                    'https://api.openai.com/v1/embeddings'
                );
            } else {
                // OpenRouter (default)
                return await this.createEmbeddingOpenAI(
                    text,
                    apiKey,
                    model,
                    'https://openrouter.ai/api/v1/embeddings',
                    { 'HTTP-Referer': 'https://obsidian.md', 'X-Title': 'Life RPG Plugin' }
                );
            }
        } catch (error) {
            console.error('Embedding Service Error:', error);
            throw error;
        }
    }

    // Calculate cosine similarity between two embeddings
    cosineSimilarity(a, b) {
        if (!a || !b || a.length !== b.length) return 0;

        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < a.length; i++) {
            dotProduct += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }

        normA = Math.sqrt(normA);
        normB = Math.sqrt(normB);

        if (normA === 0 || normB === 0) return 0;
        return dotProduct / (normA * normB);
    }

    // Find most similar entries to a query
    async findSimilarEntries(query, topK = 5) {
        const embeddings = this.plugin.settings.journalSettings?.embeddings || [];
        if (embeddings.length === 0) return [];

        // Create embedding for query
        const queryEmbedding = await this.createEmbedding(query);

        // Calculate similarities
        const similarities = embeddings.map(entry => ({
            ...entry,
            similarity: this.cosineSimilarity(queryEmbedding, entry.embedding)
        }));

        // Sort by similarity and return top K
        return similarities
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, topK);
    }

    // Find relevant entries for Elder context
    async getRelevantMemories(query, count = 3) {
        try {
            const similar = await this.findSimilarEntries(query, count);
            return similar
                .filter(e => e.similarity > 0.3) // Only include if similarity > 30%
                .map(e => ({
                    fileName: e.fileName,
                    date: e.date,
                    summary: e.summary,
                    similarity: Math.round(e.similarity * 100)
                }));
        } catch (error) {
            console.error('Error getting memories:', error);
            return [];
        }
    }

    // Create summary for embedding (shorter than full content)
    createSummary(content, maxLength = 500) {
        // Remove markdown formatting
        let text = content
            .replace(/#{1,6}\s/g, '')
            .replace(/\*\*|__/g, '')
            .replace(/\*|_/g, '')
            .replace(/```[\s\S]*?```/g, '')
            .replace(/`[^`]*`/g, '')
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
            .trim();

        // Return first maxLength characters
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    // Embed a journal entry and store it
    async embedJournalEntry(filePath, fileName, content, date) {
        const summary = this.createSummary(content);
        const embedding = await this.createEmbedding(summary);

        return {
            filePath,
            fileName,
            date,
            summary,
            embedding
        };
    }
}

// ============================================================================
// SKILL SERVICE CLASS - Skill Discovery & Leveling
// ============================================================================

class JournalAnalyzer {
    constructor(plugin) {
        this.plugin = plugin;
    }

    // Get all journal notes based on settings
    async getJournalNotes() {
        const s = this.plugin.settings.journalSettings;
        const allFiles = this.plugin.app.vault.getMarkdownFiles();

        if (s.scanMode === 'folder') {
            const folderPath = s.journalFolder.endsWith('/') ? s.journalFolder : s.journalFolder + '/';
            return allFiles.filter(f => f.path.startsWith(folderPath) || f.path.startsWith(s.journalFolder + '/'));
        } else {
            // Tag-based: need to read each file's content
            const taggedNotes = [];
            for (const file of allFiles) {
                try {
                    const content = await this.plugin.app.vault.read(file);
                    if (content.includes(s.journalTag)) {
                        taggedNotes.push(file);
                    }
                } catch (e) {
                    console.error(`Error reading file ${file.path}:`, e);
                }
            }
            return taggedNotes;
        }
    }

    // Get notes modified since last sync
    async getNewNotes() {
        const allJournals = await this.getJournalNotes();
        const lastSync = this.plugin.settings.journalSettings.lastSyncDate;

        if (!lastSync) return allJournals; // First sync - analyze all

        const lastSyncTime = new Date(lastSync).getTime();
        return allJournals.filter(f => f.stat.mtime > lastSyncTime);
    }

    // Offline keyword-based analysis
    analyzeContentOffline(content) {
        const s = this.plugin.settings.journalSettings;
        const contentLower = content.toLowerCase();

        // Domain detection
        const domainScores = {};
        for (const [domain, keywords] of Object.entries(s.domainKeywords)) {
            const matches = keywords.filter(k => contentLower.includes(k.toLowerCase()));
            domainScores[domain] = {
                matches: matches,
                count: matches.length,
                intensity: matches.length / keywords.length
            };
        }

        // Sentiment analysis
        const positiveMatches = s.sentimentKeywords.positive.filter(k => contentLower.includes(k.toLowerCase()));
        const negativeMatches = s.sentimentKeywords.negative.filter(k => contentLower.includes(k.toLowerCase()));

        const sentiment = {
            positive: positiveMatches.length,
            negative: negativeMatches.length,
            score: positiveMatches.length - negativeMatches.length,
            positiveWords: positiveMatches,
            negativeWords: negativeMatches
        };

        return { domainScores, sentiment };
    }

    // AI-powered analysis (when API key available)
    async analyzeContentWithAI(content, fileName) {
        const apiKey = this.plugin.settings.ai?.openRouterApiKey;
        if (!apiKey) return null;

        const prompt = `Analyze this journal entry and return ONLY valid JSON (no markdown, no explanation):
{
    "domains": {
        "health": 0,
        "psychologicalWellbeing": 0,
        "education": 0,
        "timeUse": 0,
        "communityVitality": 0,
        "livingStandards": 0,
        "culturalResilience": 0,
        "goodGovernance": 0,
        "ecologicalAwareness": 0
    },
    "sentiment": 0,
    "achievements": [],
    "challenges": [],
    "suggestedXP": 0,
    "suggestedHPChange": 0
}

Scoring guide:
- domains: 0-10 score based on how much the entry focuses on each life area
- sentiment: -10 (very negative) to +10 (very positive)
- achievements: list of accomplishments mentioned (strings)
- challenges: list of difficulties mentioned (strings)
- suggestedXP: 0-50 based on accomplishments and effort
- suggestedHPChange: -20 to +10 (negative for stress/challenges, positive for self-care)

Journal entry from "${fileName}":
${content.substring(0, 2000)}`;

        try {
            // Use chat with saveToHistory=false to avoid polluting the Elder conversation
            const response = await this.plugin.aiService.chat(prompt, false, false);
            // Try to extract JSON from response
            let jsonStr = response;
            if (response.includes('```')) {
                const match = response.match(/```(?:json)?\s*([\s\S]*?)```/);
                if (match) jsonStr = match[1];
            }
            return JSON.parse(jsonStr.trim());
        } catch (e) {
            console.error('AI analysis failed:', e);
            return null;
        }
    }

    // Combined analysis
    async analyzeNote(file) {
        const content = await this.plugin.app.vault.read(file);
        const offlineAnalysis = this.analyzeContentOffline(content);

        let aiAnalysis = null;
        if (this.plugin.settings.ai?.openRouterApiKey) {
            aiAnalysis = await this.analyzeContentWithAI(content, file.basename);
        }

        return {
            file: file.path,
            fileName: file.basename,
            modifiedDate: new Date(file.stat.mtime).toISOString(),
            wordCount: content.split(/\s+/).filter(w => w.length > 0).length,
            offline: offlineAnalysis,
            ai: aiAnalysis
        };
    }
}

// ============================================================================
// CHARACTER CREATION MODAL
// ============================================================================

class CharacterCreationModal extends Modal {
    constructor(app, plugin, onComplete) {
        super(app);
        this.plugin = plugin;
        this.onComplete = onComplete;
        this.currentStep = 'welcome';
        this.characterName = '';
        this.currentDomainIndex = 0;
        this.currentQuestionIndex = 0;
        this.responses = [];
        this.allQuestions = this.buildQuestionList();
        this.totalQuestions = this.allQuestions.length;
    }

    buildQuestionList() {
        const questions = [];
        for (const domainId of DOMAIN_ORDER) {
            const domainQuestions = QUESTION_BANK[domainId];
            for (const q of domainQuestions) {
                questions.push({ ...q, domain: domainId });
            }
        }
        return questions;
    }

    getCurrentQuestion() {
        let idx = 0;
        for (let d = 0; d < this.currentDomainIndex; d++) {
            idx += QUESTION_BANK[DOMAIN_ORDER[d]].length;
        }
        idx += this.currentQuestionIndex;
        return this.allQuestions[idx];
    }

    getOverallProgress() {
        let answered = 0;
        for (let d = 0; d < this.currentDomainIndex; d++) {
            answered += QUESTION_BANK[DOMAIN_ORDER[d]].length;
        }
        answered += this.currentQuestionIndex;
        return Math.round((answered / this.totalQuestions) * 100);
    }

    onOpen() {
        this.render();
    }

    onClose() {
        this.contentEl.empty();
    }

    render() {
        const { contentEl } = this;
        contentEl.empty();
        contentEl.addClass('rpg-assessment-modal');

        switch (this.currentStep) {
            case 'welcome':
                this.renderWelcome();
                break;
            case 'domain_intro':
                this.renderDomainIntro();
                break;
            case 'question':
                this.renderQuestion();
                break;
            case 'complete':
                this.renderComplete();
                break;
        }
    }

    renderWelcome() {
        const { contentEl } = this;

        contentEl.createEl('h2', { text: '🎭 Create Your Character' });

        const nameSection = contentEl.createDiv({ cls: 'rpg-name-section' });
        nameSection.createEl('label', { text: 'What should we call you?' });

        const nameInput = nameSection.createEl('input', {
            type: 'text',
            placeholder: 'Enter your name...',
            cls: 'rpg-name-input'
        });
        nameInput.value = this.characterName;
        nameInput.addEventListener('input', (e) => {
            this.characterName = e.target.value;
        });

        contentEl.createEl('h3', { text: 'Choose Your Path', cls: 'rpg-path-title' });

        const pathsContainer = contentEl.createDiv({ cls: 'rpg-paths-container' });

        // Quick Start Path
        const quickPath = pathsContainer.createDiv({ cls: 'rpg-path-card' });
        quickPath.createDiv({ cls: 'rpg-path-icon', text: '⚡' });
        quickPath.createEl('h4', { text: 'Quick Start' });
        quickPath.createEl('p', {
            text: 'Jump right in! Start with balanced stats and discover yourself through gameplay.',
            cls: 'rpg-path-desc'
        });
        quickPath.createDiv({ cls: 'rpg-path-reward', text: 'Start at Level 1' });
        const quickBtn = quickPath.createEl('button', {
            text: 'Start Adventure →',
            cls: 'rpg-primary-btn'
        });
        quickBtn.onclick = () => {
            if (!this.characterName.trim()) {
                this.characterName = 'Hero';
            }
            this.quickStart();
        };

        // Discovery Journey Path
        const journeyPath = pathsContainer.createDiv({ cls: 'rpg-path-card journey' });
        journeyPath.createDiv({ cls: 'rpg-path-icon', text: '🧭' });
        journeyPath.createEl('h4', { text: 'Discovery Journey' });
        journeyPath.createEl('p', {
            text: 'Answer 37 questions to discover your true strengths. Earn XP for each answer!',
            cls: 'rpg-path-desc'
        });
        journeyPath.createDiv({ cls: 'rpg-path-reward', text: '+5 XP per question • +50 bonus XP' });
        const journeyBtn = journeyPath.createEl('button', {
            text: 'Begin Journey →',
            cls: 'rpg-secondary-btn'
        });
        journeyBtn.onclick = () => {
            if (!this.characterName.trim()) {
                this.characterName = 'Hero';
            }
            this.currentStep = 'domain_intro';
            this.render();
        };

        contentEl.createEl('p', {
            text: "💡 Tip: You can always take the Discovery Journey later from your Character tab!",
            cls: 'rpg-modal-tip'
        });
    }

    async quickStart() {
        const s = this.plugin.settings;

        // Set default domain scores (all at 50%)
        s.domains = DEFAULT_DOMAINS.map(d => ({
            ...d,
            score: 50,
            level: 1,
            xp: 0
        }));

        s.characterProfile = {
            name: this.characterName,
            createdAt: new Date().toISOString(),
            assessmentComplete: false,  // Journey not completed
            assessmentResponses: [],
            questionsAnswered: 0
        };

        s.level = 1;
        s.maxHp = 110;
        s.hp = s.maxHp;
        s.xp = 0;

        await this.plugin.saveSettings();

        // Award character_created achievement
        const ach = s.achievements.find(a => a.id === 'character_created');
        if (ach && !ach.unlocked) {
            ach.unlocked = true;
            s.gold += ach.reward;
            s.totalGoldEarned = (s.totalGoldEarned || 0) + ach.reward;
            await this.plugin.saveSettings();
            new Notice(`🏆 Achievement: ${ach.name}! +${ach.reward}g`);
        }

        new Notice(`⚡ Character "${this.characterName}" created! Level 1`);

        this.close();
        if (this.onComplete) this.onComplete();
    }

    renderDomainIntro() {
        const { contentEl } = this;
        const domainId = DOMAIN_ORDER[this.currentDomainIndex];
        const domain = DEFAULT_DOMAINS.find(d => d.id === domainId);

        const progress = this.getOverallProgress();
        const progressBar = contentEl.createDiv({ cls: 'rpg-progress-container' });
        progressBar.createDiv({ cls: 'rpg-progress-label', text: `Progress: ${progress}%` });
        const bar = progressBar.createDiv({ cls: 'rpg-progress-bar' });
        bar.createDiv({ cls: 'rpg-progress-fill', attr: { style: `width: ${progress}%` } });

        contentEl.createEl('h2', { text: `${domain.icon} ${domain.name}` });
        contentEl.createEl('p', {
            text: DOMAIN_INTROS[domainId],
            cls: 'rpg-domain-intro-text'
        });
        contentEl.createEl('p', {
            text: `(${QUESTION_BANK[domainId].length} questions in this section)`,
            cls: 'rpg-question-count'
        });

        const btnContainer = contentEl.createDiv({ cls: 'rpg-modal-buttons' });
        const continueBtn = btnContainer.createEl('button', {
            text: 'Continue →',
            cls: 'rpg-primary-btn'
        });
        continueBtn.onclick = () => {
            this.currentStep = 'question';
            this.currentQuestionIndex = 0;
            this.render();
        };
    }

    renderQuestion() {
        const { contentEl } = this;
        const domainId = DOMAIN_ORDER[this.currentDomainIndex];
        const domainQuestions = QUESTION_BANK[domainId];
        const question = domainQuestions[this.currentQuestionIndex];
        const domain = DEFAULT_DOMAINS.find(d => d.id === domainId);

        const progress = this.getOverallProgress();
        const progressBar = contentEl.createDiv({ cls: 'rpg-progress-container' });
        progressBar.createDiv({ cls: 'rpg-progress-label', text: `Progress: ${progress}%` });
        const bar = progressBar.createDiv({ cls: 'rpg-progress-bar' });
        bar.createDiv({ cls: 'rpg-progress-fill', attr: { style: `width: ${progress}%` } });

        contentEl.createDiv({ cls: 'rpg-domain-badge', text: `${domain.icon} ${domain.name}` });

        const questionNum = this.currentQuestionIndex + 1;
        const totalInDomain = domainQuestions.length;
        contentEl.createDiv({ cls: 'rpg-question-number', text: `Question ${questionNum} of ${totalInDomain}` });

        contentEl.createEl('h3', { text: question.text, cls: 'rpg-question-text' });

        if (question.hint) {
            contentEl.createDiv({ cls: 'rpg-question-hint', text: `💡 ${question.hint}` });
        }

        const likertContainer = contentEl.createDiv({ cls: 'rpg-likert-container' });
        const labels = [
            { value: 1, label: 'Strongly Disagree', emoji: '😟' },
            { value: 2, label: 'Disagree', emoji: '😕' },
            { value: 3, label: 'Neutral', emoji: '😐' },
            { value: 4, label: 'Agree', emoji: '🙂' },
            { value: 5, label: 'Strongly Agree', emoji: '😊' }
        ];

        labels.forEach(opt => {
            const btn = likertContainer.createEl('button', { cls: 'rpg-likert-btn' });
            btn.createDiv({ cls: 'rpg-likert-emoji', text: opt.emoji });
            btn.createDiv({ cls: 'rpg-likert-value', text: opt.value.toString() });
            btn.createDiv({ cls: 'rpg-likert-label', text: opt.label });

            btn.onclick = () => this.submitResponse(question.id, opt.value);
        });

        const navContainer = contentEl.createDiv({ cls: 'rpg-nav-container' });
        if (this.currentQuestionIndex > 0 || this.currentDomainIndex > 0) {
            const backBtn = navContainer.createEl('button', { text: '← Back', cls: 'rpg-secondary-btn' });
            backBtn.onclick = () => this.goBack();
        }
    }

    async submitResponse(questionId, value) {
        const existingIdx = this.responses.findIndex(r => r.questionId === questionId);
        const isNewAnswer = existingIdx < 0;

        if (existingIdx >= 0) {
            this.responses[existingIdx].value = value;
        } else {
            this.responses.push({ questionId, value });
        }

        // Award XP for new answers
        if (isNewAnswer) {
            const xpReward = 5;
            this.plugin.settings.xp += xpReward;
            await this.plugin.saveSettings();
            new Notice(`+${xpReward} XP for answering!`);
        }

        const domainId = DOMAIN_ORDER[this.currentDomainIndex];
        const domainQuestions = QUESTION_BANK[domainId];

        if (this.currentQuestionIndex < domainQuestions.length - 1) {
            this.currentQuestionIndex++;
            this.render();
        } else {
            if (this.currentDomainIndex < DOMAIN_ORDER.length - 1) {
                this.currentDomainIndex++;
                this.currentStep = 'domain_intro';
                this.render();
            } else {
                this.currentStep = 'complete';
                this.render();
            }
        }
    }

    goBack() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
        } else if (this.currentDomainIndex > 0) {
            this.currentDomainIndex--;
            const prevDomainQuestions = QUESTION_BANK[DOMAIN_ORDER[this.currentDomainIndex]];
            this.currentQuestionIndex = prevDomainQuestions.length - 1;
        }
        this.render();
    }

    renderComplete() {
        const { contentEl } = this;

        const domainScores = calculateDomainScores(this.responses);
        const level = calculateLevelFromScores(domainScores);
        const title = getCharacterTitle(level);

        contentEl.createEl('h2', { text: '🎉 Journey Complete!' });

        // Show rewards earned
        const rewardsBox = contentEl.createDiv({ cls: 'rpg-rewards-box' });
        rewardsBox.createEl('h4', { text: '🎁 Rewards Earned' });
        const totalXP = (this.responses.length * 5) + 50; // 5 per question + 50 bonus
        rewardsBox.createDiv({ cls: 'rpg-reward-item', text: `✨ ${this.responses.length * 5} XP from questions` });
        rewardsBox.createDiv({ cls: 'rpg-reward-item bonus', text: `🌟 +50 XP completion bonus!` });
        rewardsBox.createDiv({ cls: 'rpg-reward-total', text: `Total: ${totalXP} XP` });

        const card = contentEl.createDiv({ cls: 'rpg-character-card' });
        card.createDiv({ cls: 'rpg-card-title', text: title });
        card.createEl('h3', { text: this.characterName });
        card.createDiv({ cls: 'rpg-card-level', text: `Level ${level}` });

        const scoresSection = contentEl.createDiv({ cls: 'rpg-scores-section' });
        scoresSection.createEl('h4', { text: 'Your Domain Scores' });

        const sortedDomains = DOMAIN_ORDER.map(id => ({
            id,
            score: domainScores[id],
            ...DEFAULT_DOMAINS.find(d => d.id === id)
        })).sort((a, b) => b.score - a.score);

        scoresSection.createDiv({ cls: 'rpg-section-label', text: '💪 Top Strengths' });
        sortedDomains.slice(0, 3).forEach((d, i) => {
            const medals = ['🥇', '🥈', '🥉'];
            scoresSection.createDiv({
                cls: 'rpg-score-row strength',
                text: `${medals[i]} ${d.icon} ${d.name}: ${d.score}%`
            });
        });

        scoresSection.createDiv({ cls: 'rpg-section-label', text: '🌱 Growth Areas' });
        sortedDomains.slice(-3).reverse().forEach(d => {
            scoresSection.createDiv({
                cls: 'rpg-score-row growth',
                text: `🎯 ${d.icon} ${d.name}: ${d.score}%`
            });
        });

        const chartSection = contentEl.createDiv({ cls: 'rpg-chart-section' });
        chartSection.createEl('h4', { text: 'All Domains' });

        DOMAIN_ORDER.forEach(domainId => {
            const domain = DEFAULT_DOMAINS.find(d => d.id === domainId);
            const score = domainScores[domainId];

            const row = chartSection.createDiv({ cls: 'rpg-domain-bar-row' });
            row.createDiv({ cls: 'rpg-domain-bar-label', text: `${domain.icon} ${domain.name}` });
            const barContainer = row.createDiv({ cls: 'rpg-domain-bar-container' });
            barContainer.createDiv({
                cls: 'rpg-domain-bar-fill',
                attr: { style: `width: ${score}%; background-color: ${domain.color}` }
            });
            row.createDiv({ cls: 'rpg-domain-bar-value', text: `${score}%` });
        });

        const btnContainer = contentEl.createDiv({ cls: 'rpg-modal-buttons' });
        const confirmBtn = btnContainer.createEl('button', {
            text: '✨ Apply Results',
            cls: 'rpg-primary-btn'
        });
        confirmBtn.onclick = () => {
            this.finalizeCharacter(domainScores, level);
        };
    }

    async finalizeCharacter(domainScores, level) {
        const s = this.plugin.settings;
        const isNewCharacter = !s.characterProfile?.name;

        s.domains = DEFAULT_DOMAINS.map(d => ({
            ...d,
            score: domainScores[d.id],
            level: Math.floor(domainScores[d.id] / 10) + 1,
            xp: 0
        }));

        // Give completion bonus XP
        const bonusXP = 50;
        s.xp += bonusXP;

        s.characterProfile = {
            name: this.characterName || s.characterProfile?.name || 'Hero',
            createdAt: s.characterProfile?.createdAt || new Date().toISOString(),
            assessmentComplete: true,
            assessmentResponses: this.responses,
            questionsAnswered: this.responses.length
        };

        s.level = level;
        s.maxHp = 100 + (level * 10);
        s.hp = s.maxHp;

        await this.plugin.saveSettings();

        // Check for journey completion achievement
        const journeyAch = s.achievements.find(a => a.id === 'journey_complete');
        if (journeyAch && !journeyAch.unlocked) {
            journeyAch.unlocked = true;
            s.gold += journeyAch.reward;
            s.totalGoldEarned += journeyAch.reward;
            await this.plugin.saveSettings();
            new Notice(`🏆 Achievement Unlocked: ${journeyAch.name}! +${journeyAch.reward}g`);
        }

        // Also check character_created if new
        if (isNewCharacter) {
            const ach = s.achievements.find(a => a.id === 'character_created');
            if (ach && !ach.unlocked) {
                ach.unlocked = true;
                s.gold += ach.reward;
                s.totalGoldEarned += ach.reward;
                await this.plugin.saveSettings();
                new Notice(`🏆 Achievement Unlocked: ${ach.name}! +${ach.reward}g`);
            }
        }

        new Notice(`🎉 Journey complete! +${bonusXP} bonus XP! Now Level ${level}!`);

        this.close();
        if (this.onComplete) this.onComplete();
    }
}

// ============================================================================
// ELDER SETTINGS MODAL - Customize AI Persona
// ============================================================================

class ElderSettingsModal extends Modal {
    constructor(app, plugin, onComplete) {
        super(app);
        this.plugin = plugin;
        this.onComplete = onComplete;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.empty();
        contentEl.addClass('rpg-elder-settings-modal');

        const s = this.plugin.settings;
        if (!s.ai) s.ai = { ...DEFAULT_AI_SETTINGS };
        if (!s.ai.elderPersona) s.ai.elderPersona = { ...DEFAULT_AI_SETTINGS.elderPersona };
        if (!s.ai.elderPrompts) s.ai.elderPrompts = { ...DEFAULT_AI_SETTINGS.elderPrompts };

        contentEl.createEl('h2', { text: '🧙 Customize Your Elder' });
        contentEl.createEl('p', {
            text: 'Shape the personality and wisdom of your guide.',
            cls: 'rpg-modal-subtitle'
        });

        // === PERSONA SECTION ===
        const personaSection = contentEl.createDiv({ cls: 'rpg-settings-section' });
        personaSection.createEl('h3', { text: '👤 Elder Identity' });

        // Name
        const nameRow = personaSection.createDiv({ cls: 'rpg-setting-row' });
        nameRow.createEl('label', { text: 'Name' });
        const nameInput = nameRow.createEl('input', { type: 'text' });
        nameInput.value = s.ai.elderPersona.name;
        nameInput.placeholder = 'The Elder';
        nameInput.onchange = (e) => s.ai.elderPersona.name = e.target.value;

        // Title
        const titleRow = personaSection.createDiv({ cls: 'rpg-setting-row' });
        titleRow.createEl('label', { text: 'Title' });
        const titleInput = titleRow.createEl('input', { type: 'text' });
        titleInput.value = s.ai.elderPersona.title;
        titleInput.placeholder = 'Keeper of Wisdom';
        titleInput.onchange = (e) => s.ai.elderPersona.title = e.target.value;

        // Greeting
        const greetingRow = personaSection.createDiv({ cls: 'rpg-setting-row vertical' });
        greetingRow.createEl('label', { text: 'Greeting Message' });
        const greetingInput = greetingRow.createEl('textarea');
        greetingInput.value = s.ai.elderPersona.greeting;
        greetingInput.placeholder = 'Greetings, traveler...';
        greetingInput.rows = 2;
        greetingInput.onchange = (e) => s.ai.elderPersona.greeting = e.target.value;

        // Personality Preset
        const personalityRow = personaSection.createDiv({ cls: 'rpg-setting-row' });
        personalityRow.createEl('label', { text: 'Personality' });
        const personalitySelect = personalityRow.createEl('select');

        Object.entries(ELDER_PERSONALITIES).forEach(([id, preset]) => {
            const option = personalitySelect.createEl('option', { value: id, text: preset.name });
            if (id === s.ai.elderPersona.personality) option.selected = true;
        });
        personalitySelect.onchange = (e) => s.ai.elderPersona.personality = e.target.value;

        // Preview personality
        const previewBox = personaSection.createDiv({ cls: 'rpg-personality-preview' });
        const updatePreview = () => {
            const preset = ELDER_PERSONALITIES[personalitySelect.value];
            previewBox.innerHTML = `
                <div class="rpg-preview-title">${preset.name}</div>
                <div class="rpg-preview-style">${preset.style}</div>
                <div class="rpg-preview-tone"><em>${preset.tone}</em></div>
            `;
        };
        updatePreview();
        personalitySelect.onchange = (e) => {
            s.ai.elderPersona.personality = e.target.value;
            updatePreview();
        };

        // === CUSTOM KNOWLEDGE ===
        const knowledgeSection = contentEl.createDiv({ cls: 'rpg-settings-section' });
        knowledgeSection.createEl('h3', { text: '📚 Personal Knowledge' });
        knowledgeSection.createEl('p', {
            text: 'Add context about yourself that the Elder should know (goals, background, preferences).',
            cls: 'rpg-setting-desc'
        });

        const knowledgeInput = knowledgeSection.createEl('textarea', { cls: 'rpg-large-textarea' });
        knowledgeInput.value = s.ai.customKnowledge || '';
        knowledgeInput.placeholder = 'Example:\n- I am a photographer transitioning careers\n- My main goal is to find my first client by end of month\n- I prefer actionable advice over philosophical musings\n- I struggle with procrastination';
        knowledgeInput.rows = 5;
        knowledgeInput.onchange = (e) => s.ai.customKnowledge = e.target.value;

        // === CUSTOM INSTRUCTIONS ===
        const instructionsSection = contentEl.createDiv({ cls: 'rpg-settings-section' });
        instructionsSection.createEl('h3', { text: '📜 Custom Instructions' });
        instructionsSection.createEl('p', {
            text: 'Additional instructions for how the Elder should behave or respond.',
            cls: 'rpg-setting-desc'
        });

        const instructionsInput = instructionsSection.createEl('textarea', { cls: 'rpg-large-textarea' });
        instructionsInput.value = s.ai.customSystemPrompt || '';
        instructionsInput.placeholder = 'Example:\n- Always end with an actionable next step\n- Reference Vietnamese culture when relevant\n- Keep responses under 200 words\n- Focus on practical advice, not theory';
        instructionsInput.rows = 4;
        instructionsInput.onchange = (e) => s.ai.customSystemPrompt = e.target.value;

        // === QUICK PROMPTS ===
        const promptsSection = contentEl.createDiv({ cls: 'rpg-settings-section' });
        promptsSection.createEl('h3', { text: '⚡ Quick Wisdom Prompts' });
        promptsSection.createEl('p', {
            text: 'Customize what happens when you click the quick wisdom buttons.',
            cls: 'rpg-setting-desc'
        });

        const prompts = [
            { id: 'guidance', label: '🔮 Guidance', default: DEFAULT_AI_SETTINGS.elderPrompts.guidance },
            { id: 'challenge', label: '⚔️ Challenge', default: DEFAULT_AI_SETTINGS.elderPrompts.challenge },
            { id: 'reflection', label: '🪞 Reflection', default: DEFAULT_AI_SETTINGS.elderPrompts.reflection },
            { id: 'motivation', label: '🔥 Motivation', default: DEFAULT_AI_SETTINGS.elderPrompts.motivation }
        ];

        prompts.forEach(prompt => {
            const promptRow = promptsSection.createDiv({ cls: 'rpg-setting-row vertical' });
            promptRow.createEl('label', { text: prompt.label });
            const promptInput = promptRow.createEl('textarea');
            promptInput.value = s.ai.elderPrompts[prompt.id] || prompt.default;
            promptInput.placeholder = prompt.default;
            promptInput.rows = 2;
            promptInput.onchange = (e) => s.ai.elderPrompts[prompt.id] = e.target.value;
        });

        // === BUTTONS ===
        const buttonRow = contentEl.createDiv({ cls: 'rpg-modal-buttons' });

        const resetBtn = buttonRow.createEl('button', {
            text: '🔄 Reset to Defaults',
            cls: 'rpg-btn secondary'
        });
        resetBtn.onclick = async () => {
            s.ai.elderPersona = { ...DEFAULT_AI_SETTINGS.elderPersona };
            s.ai.elderPrompts = { ...DEFAULT_AI_SETTINGS.elderPrompts };
            s.ai.customKnowledge = '';
            s.ai.customSystemPrompt = '';
            await this.plugin.saveSettings();
            this.onOpen(); // Re-render
        };

        const saveBtn = buttonRow.createEl('button', {
            text: '💾 Save Changes',
            cls: 'rpg-btn primary'
        });
        saveBtn.onclick = async () => {
            await this.plugin.saveSettings();
            new Notice('Elder settings saved!');
            this.close();
            if (this.onComplete) this.onComplete();
        };
    }

    onClose() {
        this.contentEl.empty();
    }
}

// ============================================================================
// AI QUEST GENERATOR MODAL
// ============================================================================

class AIQuestGeneratorModal extends Modal {
    constructor(app, plugin, onComplete) {
        super(app);
        this.plugin = plugin;
        this.onComplete = onComplete;
        this.generatedQuests = [];
        this.isLoading = false;
    }

    onOpen() {
        this.render();
    }

    onClose() {
        this.contentEl.empty();
    }

    render() {
        const { contentEl } = this;
        contentEl.empty();
        contentEl.addClass('rpg-ai-modal');

        const hasApiKey = !!this.plugin.settings.ai?.openRouterApiKey;

        contentEl.createEl('h2', { text: '✨ Quest Generator' });

        // Show weakest domains
        const s = this.plugin.settings;
        const sortedDomains = [...s.domains].sort((a, b) => a.score - b.score);
        const weakestDomains = sortedDomains.slice(0, 3);

        const infoSection = contentEl.createDiv({ cls: 'rpg-ai-info' });
        infoSection.createEl('p', { text: 'Generate quests to improve your weakest domains:' });
        weakestDomains.forEach(d => {
            infoSection.createDiv({ cls: 'rpg-domain-tag', text: `${d.icon} ${d.name} (${d.score}%)` });
        });

        if (this.isLoading) {
            contentEl.createDiv({ cls: 'rpg-loading', text: '🎲 Generating quests...' });
            return;
        }

        if (this.generatedQuests.length > 0) {
            this.renderGeneratedQuests(contentEl);
            return;
        }

        // Generate buttons
        const btnContainer = contentEl.createDiv({ cls: 'rpg-modal-buttons' });

        // Smart generate (always available)
        const smartBtn = btnContainer.createEl('button', {
            text: '📚 Smart Generate (3 Quests)',
            cls: 'rpg-primary-btn'
        });
        smartBtn.onclick = () => this.generateSmartQuests();

        // AI generate (only with API key)
        if (hasApiKey) {
            const aiBtn = btnContainer.createEl('button', {
                text: '🤖 AI Generate (Enhanced)',
                cls: 'rpg-secondary-btn'
            });
            aiBtn.onclick = () => this.generateAIQuests();
        } else {
            contentEl.createDiv({
                cls: 'rpg-info-note',
                text: '💡 Add an API key in Settings to unlock AI-enhanced quest generation with personalized suggestions.'
            });
        }
    }

    // Smart quest generation - works offline
    generateSmartQuests() {
        const s = this.plugin.settings;
        const sortedDomains = [...s.domains].sort((a, b) => a.score - b.score);
        const weakestDomains = sortedDomains.slice(0, 3);

        this.generatedQuests = weakestDomains.map(domain => {
            const tips = COACHING_TIPS[domain.id] || COACHING_TIPS.psychologicalWellbeing;
            const randomTip = tips[Math.floor(Math.random() * tips.length)];

            return {
                name: randomTip.tip,
                xp: 15 + Math.floor(Math.random() * 15),
                gold: 5 + Math.floor(Math.random() * 10),
                domain: domain.id,
                difficulty: 'medium',
                source: 'smart'
            };
        });

        this.render();
    }

    // AI quest generation - requires API key
    async generateAIQuests() {
        this.isLoading = true;
        this.render();

        try {
            const aiService = new AIService(this.plugin);
            this.generatedQuests = await aiService.generateQuests(3);
            this.generatedQuests = this.generatedQuests.map(q => ({ ...q, source: 'ai' }));
            this.isLoading = false;
            this.render();
        } catch (error) {
            this.isLoading = false;
            new Notice(`❌ ${error.message}`);
            // Fallback to smart generation
            this.generateSmartQuests();
        }
    }

    renderGeneratedQuests(contentEl) {
        contentEl.createEl('h3', { text: 'Generated Quests' });

        this.generatedQuests.forEach((quest, index) => {
            const questEl = contentEl.createDiv({ cls: 'rpg-generated-quest' });

            const domain = this.plugin.settings.domains.find(d => d.id === quest.domain);
            const domainIcon = domain ? domain.icon : '📌';

            questEl.createDiv({ cls: 'rpg-quest-name', text: quest.name });
            questEl.createDiv({
                cls: 'rpg-quest-meta',
                text: `${domainIcon} ${quest.domain} | ${quest.difficulty} | +${quest.xp}xp +${quest.gold}g`
            });

            const addBtn = questEl.createEl('button', { text: 'Add Quest', cls: 'rpg-add-btn' });
            addBtn.onclick = async () => {
                this.plugin.settings.quests.push({
                    name: quest.name,
                    domain: quest.domain,
                    difficulty: quest.difficulty,
                    xp: quest.xp,
                    gold: quest.gold,
                    completed: false,
                    completedDate: null,
                    aiGenerated: true
                });

                // Track AI quest generation
                if (!this.plugin.settings.aiQuestsGenerated) {
                    this.plugin.settings.aiQuestsGenerated = 0;
                }
                this.plugin.settings.aiQuestsGenerated++;

                await this.plugin.saveSettings();
                this.plugin.checkAchievements();

                addBtn.disabled = true;
                addBtn.setText('✓ Added');
                new Notice(`⚔️ Quest added: ${quest.name}`);
            };
        });

        const btnContainer = contentEl.createDiv({ cls: 'rpg-modal-buttons' });

        const regenerateBtn = btnContainer.createEl('button', {
            text: '🔄 Generate More',
            cls: 'rpg-secondary-btn'
        });
        regenerateBtn.onclick = () => {
            this.generatedQuests = [];
            this.generateQuests();
        };

        const closeBtn = btnContainer.createEl('button', {
            text: 'Done',
            cls: 'rpg-primary-btn'
        });
        closeBtn.onclick = () => {
            this.close();
            if (this.onComplete) this.onComplete();
        };
    }
}

// ============================================================================
// HERO DASHBOARD VIEW
// ============================================================================

class NewHabitModal extends Modal {
    constructor(app, plugin, onSubmit, habitIndex = null) {
        super(app);
        this.plugin = plugin;
        this.onSubmit = onSubmit;
        this.habitIndex = habitIndex;
        this.isEdit = habitIndex !== null && habitIndex !== undefined;
    }

    onOpen() {
        const { contentEl } = this;
        const existing = this.isEdit ? this.plugin.settings.habits[this.habitIndex] : null;
        contentEl.createEl("h2", { text: this.isEdit ? "Edit Habit" : "Create New Habit" });

        let name = existing?.name || "";
        let xp = existing?.xp ?? 10;
        let gold = existing?.gold ?? 5;
        let domain = existing?.domain || 'health';
        let difficulty = existing?.difficulty || 'medium';
        let skillXp = existing?.skillXp ?? 10;
        let bossDamage = existing?.bossDamage ?? 10;
        const linkedSkillIds = new Set(existing?.linkedSkillIds || []);
        const linkedBossIds = new Set(existing?.linkedBossIds || []);

        new Setting(contentEl).setName("Habit Name").addText(text => {
            text.setValue(name);
            text.onChange(value => name = value);
        });

        new Setting(contentEl).setName("Life Domain").addDropdown(dd => {
            this.plugin.settings.domains.forEach(d => dd.addOption(d.id, `${d.icon} ${d.name}`));
            dd.setValue(domain);
            dd.onChange(value => domain = value);
        });

        new Setting(contentEl).setName("Difficulty").addDropdown(dd => {
            Object.keys(DIFFICULTY).forEach(d => dd.addOption(d, DIFFICULTY[d].label));
            dd.setValue(difficulty);
            dd.onChange(value => difficulty = value);
        });

        new Setting(contentEl).setName("Base XP").addText(text => {
            text.setValue(String(xp));
            text.onChange(value => xp = Number(value));
        });

        new Setting(contentEl).setName("Base Gold").addText(text => {
            text.setValue(String(gold));
            text.onChange(value => gold = Number(value));
        });

        new Setting(contentEl).setName("Spell XP").setDesc("XP granted to each linked spell when this habit is completed.").addText(text => {
            text.setValue(String(skillXp));
            text.onChange(value => skillXp = Number(value));
        });

        new Setting(contentEl).setName("Boss damage").setDesc("Daño aplicado a cada boss vinculado cuando se complete el hábito.").addText(text => {
            text.setValue(String(bossDamage));
            text.onChange(value => bossDamage = Number(value));
        });

        const availableSkills = new SkillService(this.plugin).getSkills();
        contentEl.createEl("h3", { text: "Linked Spells" });
        if (availableSkills.length === 0) {
            contentEl.createEl("p", { text: "Create spells in the Skills tab before linking them to habits." });
        } else {
            availableSkills.forEach(skill => {
                new Setting(contentEl)
                    .setName(skill.name)
                    .setDesc(`${skill.spellSchool || skill.category} • Lv. ${skill.level}`)
                    .addToggle(toggle => {
                        toggle.setValue(linkedSkillIds.has(skill.id));
                        toggle.onChange(value => {
                            if (value) linkedSkillIds.add(skill.id);
                            else linkedSkillIds.delete(skill.id);
                        });
                    });
            });
        }

        const activeBosses = (this.plugin.settings.bossFights || []).filter(boss => !boss.defeated);
        contentEl.createEl("h3", { text: "Bosses vinculados" });
        if (activeBosses.length === 0) {
            contentEl.createEl("p", { text: "No hay bosses activos. El hábito puede guardarse sin boss vinculado.", cls: "rpg-subtitle" });
        } else {
            activeBosses.forEach(boss => {
                new Setting(contentEl)
                    .setName(boss.name)
                    .setDesc(`${boss.currentHp}/${boss.maxHp} HP`)
                    .addToggle(toggle => {
                        toggle.setValue(linkedBossIds.has(boss.id));
                        toggle.onChange(value => {
                            if (value) linkedBossIds.add(boss.id);
                            else linkedBossIds.delete(boss.id);
                        });
                    });
            });
        }

        new Setting(contentEl).addButton(btn => btn
            .setButtonText(this.isEdit ? "Save" : "Create")
            .setCta()
            .onClick(async () => {
                if (!name.trim()) {
                    new Notice("El hábito necesita un nombre.");
                    return;
                }

                const payload = {
                    name: name.trim(),
                    xp,
                    gold,
                    domain,
                    difficulty,
                    linkedSkillIds: Array.from(linkedSkillIds),
                    linkedBossIds: Array.from(linkedBossIds),
                    bossDamage: Number(bossDamage) || 10,
                    skillXp: Number(skillXp) || 10
                };

                if (this.isEdit && existing) {
                    const oldNorm = this.plugin.normalizeName(existing.name);
                    const newNorm = this.plugin.normalizeName(payload.name);
                    if (oldNorm !== newNorm) {
                        this.plugin.dismissNativeHabitName(existing.name);
                    }
                    Object.assign(existing, payload);
                    if (!existing.id) {
                        existing.id = `habit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                    }
                } else {
                    this.plugin.settings.habits.push({
                        id: `habit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                        ...payload,
                        completed: false,
                        streak: 0,
                        bestStreak: 0,
                        lastCompletedDate: null
                    });
                }

                await this.plugin.saveSettings();
                this.plugin.checkAchievements();
                this.onSubmit();
                this.close();
            }));
    }
    onClose() { this.contentEl.empty(); }
}

class ConfirmDeleteHabitModal extends Modal {
    constructor(app, plugin, habitIndex, onConfirm) {
        super(app);
        this.plugin = plugin;
        this.habitIndex = habitIndex;
        this.onConfirm = onConfirm;
    }

    onOpen() {
        const { contentEl } = this;
        const habit = this.plugin.settings.habits[this.habitIndex];
        const name = habit?.name || 'este hábito';
        contentEl.createEl("h2", { text: "Eliminar hábito" });
        contentEl.createEl("p", {
            text: `¿Eliminar «${name}» de Daily Rituals? No se volverá a auto-crear.`
        });
        contentEl.createEl("p", {
            cls: "rpg-subtitle",
            text: "Esto no quita líneas [habito::] de la plantilla o nota semanal."
        });

        new Setting(contentEl)
            .addButton(btn => btn
                .setButtonText("Cancelar")
                .onClick(() => this.close()))
            .addButton(btn => btn
                .setButtonText("Eliminar")
                .setWarning()
                .onClick(async () => {
                    await this.plugin.removeHabit(this.habitIndex);
                    this.onConfirm();
                    this.close();
                }));
    }

    onClose() { this.contentEl.empty(); }
}

class ConfirmDeleteHitoModal extends Modal {
    constructor(app, { hitoLabel, clearOnly, onConfirm }) {
        super(app);
        this.hitoLabel = hitoLabel;
        this.clearOnly = clearOnly;
        this.onConfirm = onConfirm;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.createEl('h2', { text: this.clearOnly ? 'Vaciar hito' : 'Borrar hito' });
        contentEl.createEl('p', {
            text: this.clearOnly
                ? `¿Vaciar ${this.hitoLabel}? Se borra el contenido; el slot queda en el diario.`
                : `¿Borrar ${this.hitoLabel}? Esta acción no guarda la nota hasta que pulses Guardar.`
        });
        new Setting(contentEl)
            .addButton(btn => btn
                .setButtonText('Cancelar')
                .onClick(() => this.close()))
            .addButton(btn => btn
                .setButtonText(this.clearOnly ? 'Vaciar' : 'Borrar')
                .setWarning()
                .onClick(() => {
                    this.onConfirm();
                    this.close();
                }));
    }

    onClose() { this.contentEl.empty(); }
}

class ConfirmUnsavedHitoEditorModal extends Modal {
    constructor(app, { onDiscard, onSave }) {
        super(app);
        this.onDiscard = onDiscard;
        this.onSave = onSave;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.createEl('h2', { text: '¿Salir sin guardar?' });
        contentEl.createEl('p', {
            text: 'Hay cambios en la historia de hoy que aún no están en la nota diaria.'
        });
        new Setting(contentEl)
            .addButton(btn => {
                btn.setButtonText('Salir sin guardar')
                    .onClick(() => {
                        this.onDiscard();
                        this.close();
                    });
                btn.buttonEl.addClass('rpg-btn-ghost-danger');
            })
            .addButton(btn => btn
                .setButtonText('Guardar y salir')
                .setCta()
                .onClick(async () => {
                    await this.onSave();
                    this.close();
                }));
    }

    onClose() { this.contentEl.empty(); }
}

class ConfirmClearActivityLogModal extends Modal {
    constructor(app, plugin, onDone) {
        super(app);
        this.plugin = plugin;
        this.onDone = onDone;
        this.clearArchives = false;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.createEl("h2", { text: "Clear Activity Log" });
        contentEl.createEl("p", { text: "¿Borrar el log vivo de actividad?" });

        new Setting(contentEl)
            .setName("También borrar archivos mensuales")
            .setDesc("Si está activo, se eliminan activityLogArchives.")
            .addToggle(toggle => toggle
                .setValue(false)
                .onChange(value => this.clearArchives = value));

        new Setting(contentEl)
            .addButton(btn => btn
                .setButtonText("Cancelar")
                .onClick(() => this.close()))
            .addButton(btn => btn
                .setButtonText("Clear Log")
                .setWarning()
                .onClick(async () => {
                    this.plugin.settings.activityLog = [];
                    if (this.clearArchives) {
                        this.plugin.settings.activityLogArchives = {};
                    }
                    await this.plugin.saveSettings();
                    new Notice(this.clearArchives
                        ? "Activity log y archivos borrados."
                        : "Activity log borrado (archivos conservados).");
                    this.onDone();
                    this.close();
                }));
    }

    onClose() { this.contentEl.empty(); }
}

class TomeKnowledgeModal extends Modal {
    constructor(app, plugin, lootId, kind = 'tome') {
        super(app);
        this.plugin = plugin;
        this.lootId = lootId;
        this.kind = kind === 'flower' ? 'flower' : 'tome';
    }

    getLootItem() {
        return this.kind === 'flower'
            ? this.plugin.getFlowerById(this.lootId)
            : this.plugin.getTomeById(this.lootId);
    }

    renderLootPreview(parentEl, loot, unlocked) {
        const wrap = parentEl.createDiv({
            cls: `rpg-tome-modal-preview ${unlocked ? 'unlocked' : 'locked'}${this.kind === 'flower' ? ' flower' : ''}`
        });
        if (unlocked) {
            const outer = wrap.createDiv({ cls: 'rpg-tome-art-outer' });
            const inner = outer.createDiv({ cls: 'rpg-tome-art-inner' });
            this.renderLootImage(inner, loot.flatPath, loot.name);
        } else {
            const slot = wrap.createDiv({ cls: 'rpg-tome-locked-frame' });
            this.renderLootImage(slot, loot.flatPath, loot.name, true);
        }
        return wrap;
    }

    renderLootImage(parentEl, flatPath, alt, locked = false) {
        const trimmed = (flatPath || '').trim();
        const placeholder = this.kind === 'flower' ? '🌸' : '📖';
        if (trimmed) {
            const file = this.app.vault.getAbstractFileByPath(trimmed);
            if (file) {
                const img = parentEl.createEl('img', {
                    cls: `rpg-tome-flat-img${locked ? ' locked' : ''}`
                });
                img.src = this.app.vault.adapter.getResourcePath(file.path);
                img.alt = alt || '';
                return;
            }
        }
        parentEl.createDiv({ cls: 'rpg-vault-image-placeholder', text: placeholder });
    }

    onOpen() {
        const { contentEl } = this;
        const loot = this.getLootItem();
        const noun = this.kind === 'flower' ? 'Flor' : 'Tomo';
        if (!loot) {
            contentEl.createEl('p', { text: `${noun} no encontrada.` });
            return;
        }

        const boss = (this.plugin.settings.bossFights || [])
            .find(b => String(b.id) === String(loot.bossId));
        const unlocked = !!loot.unlocked;

        contentEl.createEl('h2', { text: loot.name || noun });
        this.renderLootPreview(contentEl, loot, unlocked);

        if (unlocked && boss) {
            contentEl.createEl('p', { cls: 'rpg-tome-boss-label', text: `Boss: ${boss.name}` });
        } else if (!loot.bossId) {
            contentEl.createEl('p', { cls: 'rpg-subtitle', text: 'Sin boss asignado.' });
        } else {
            contentEl.createEl('p', {
                cls: 'rpg-subtitle',
                text: `Bloqueado — derrota al boss para revelar est${this.kind === 'flower' ? 'a flor' : 'e tomo'}.`
            });
        }

        contentEl.createEl('h3', {
            text: this.kind === 'flower' ? 'Esta flor representa' : 'Este tomo representa'
        });
        const represents = (boss?.description || loot.description || '').trim() || 'Sin descripción';
        contentEl.createEl('p', { cls: 'rpg-tome-represents', text: represents });

        const report = loot.damageReport || (loot.bossId
            ? this.plugin.getTomeDamageBreakdown(loot.bossId)
            : { questTotal: 0, habitTotal: 0, quests: [], habits: [] });

        contentEl.createEl('h3', { text: 'Quest realizados' });
        contentEl.createEl('p', { text: `${report.questTotal || 0} daño` });
        if ((report.quests || []).length > 0) {
            const questList = contentEl.createEl('ul', { cls: 'rpg-tome-damage-list' });
            report.quests.forEach(row => {
                questList.createEl('li', { text: `${row.name} ${row.damage} daño` });
            });
        }

        contentEl.createEl('h3', { text: 'Rituales diarios' });
        if ((report.habits || []).length === 0) {
            contentEl.createEl('p', { cls: 'rpg-subtitle', text: 'Sin daño de rituales registrado.' });
        } else {
            const habitList = contentEl.createEl('ul', { cls: 'rpg-tome-damage-list' });
            report.habits.forEach(row => {
                habitList.createEl('li', { text: `${row.name} ${row.damage} daño` });
            });
        }
    }

    onClose() { this.contentEl.empty(); }
}

class NewQuestModal extends Modal {
    constructor(app, plugin, onSubmit) {
        super(app);
        this.plugin = plugin;
        this.onSubmit = onSubmit;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.createEl("h2", { text: "Create New Quest" });

        let name = "";
        let xp = 50;
        let gold = 25;
        let domain = 'education';
        let difficulty = 'medium';
        let deadline = "";

        new Setting(contentEl).setName("Quest Name").addText(text => text.onChange(value => name = value));

        new Setting(contentEl).setName("Life Domain").addDropdown(dd => {
            this.plugin.settings.domains.forEach(d => dd.addOption(d.id, `${d.icon} ${d.name}`));
            dd.setValue(domain);
            dd.onChange(value => domain = value);
        });

        new Setting(contentEl).setName("Difficulty").addDropdown(dd => {
            Object.keys(DIFFICULTY).forEach(d => dd.addOption(d, DIFFICULTY[d].label));
            dd.setValue(difficulty);
            dd.onChange(value => difficulty = value);
        });

        new Setting(contentEl).setName("Deadline (optional)").addText(text => {
            text.inputEl.type = 'date';
            text.onChange(value => deadline = value);
        });

        new Setting(contentEl).setName("XP Reward").addText(text => {
            text.setValue("50");
            text.onChange(value => xp = Number(value));
        });

        new Setting(contentEl).setName("Gold Reward").addText(text => {
            text.setValue("25");
            text.onChange(value => gold = Number(value));
        });

        new Setting(contentEl).addButton(btn => btn
            .setButtonText("Create Quest")
            .setCta()
            .onClick(async () => {
                if (name) {
                    this.plugin.settings.quests.push({
                        name, xp, gold, domain, difficulty, deadline,
                        completed: false,
                        completedDate: null
                    });
                    await this.plugin.saveSettings();
                    this.onSubmit();
                    this.close();
                }
            }));
    }
    onClose() { this.contentEl.empty(); }
}

class NewBadHabitModal extends Modal {
    constructor(app, plugin, onSubmit) {
        super(app);
        this.plugin = plugin;
        this.onSubmit = onSubmit;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.createEl("h2", { text: "Track Bad Habit" });

        let name = "";
        let hpCost = 10;
        let goldPenalty = 5;

        new Setting(contentEl).setName("Bad Habit Name").addText(text => text.onChange(value => name = value));
        new Setting(contentEl).setName("HP Cost").addText(text => {
            text.setValue("10");
            text.onChange(value => hpCost = Number(value));
        });
        new Setting(contentEl).setName("Gold Penalty").addText(text => {
            text.setValue("5");
            text.onChange(value => goldPenalty = Number(value));
        });

        new Setting(contentEl).addButton(btn => btn
            .setButtonText("Track")
            .setCta()
            .onClick(async () => {
                if (name) {
                    this.plugin.settings.badHabits.push({
                        name, hpCost, goldPenalty, triggerCount: 0
                    });
                    await this.plugin.saveSettings();
                    this.onSubmit();
                    this.close();
                }
            }));
    }
    onClose() { this.contentEl.empty(); }
}

class NewRewardModal extends Modal {
    constructor(app, plugin, onSubmit) {
        super(app);
        this.plugin = plugin;
        this.onSubmit = onSubmit;
    }
    onOpen() {
        const { contentEl } = this;
        contentEl.createEl("h2", { text: "Create Shop Reward" });
        let name = "";
        let cost = 50;

        new Setting(contentEl).setName("Reward Name").addText(text => text.onChange(value => name = value));
        new Setting(contentEl).setName("Gold Cost").addText(text => {
            text.setValue("50");
            text.onChange(value => cost = Number(value));
        });

        new Setting(contentEl).addButton(btn => btn.setButtonText("Create").setCta().onClick(async () => {
            if (name) {
                this.plugin.settings.rewards.push({ name, cost });
                await this.plugin.saveSettings();
                this.onSubmit();
                this.close();
            }
        }));
    }
    onClose() { this.contentEl.empty(); }
}

// ============================================================================
// VOW EDITOR MODAL (create / edit)
// ============================================================================
class VowEditorModal extends Modal {
    constructor(app, plugin, onSubmit, vowId = null) {
        super(app);
        this.plugin = plugin;
        this.onSubmit = onSubmit;
        this.vowId = vowId;
        this.isEdit = !!vowId;
    }

    onOpen() {
        const { contentEl } = this;
        const service = new VowService(this.plugin);
        const existing = this.isEdit ? service.getVow(this.vowId) : null;

        if (this.isEdit && !existing) {
            contentEl.createEl('p', { text: 'Vow no encontrado.' });
            return;
        }

        contentEl.createEl('h2', { text: this.isEdit ? 'Editar vow' : 'Nuevo vow' });
        contentEl.createEl('p', {
            cls: 'rpg-modal-subtitle',
            text: 'Al completar la grilla, el estandarte multiplica XP (xpBonus) y daño (damageBonus) en quests de las escuelas y en hábitos/quests de los life domains marcados. Podés seguir vinculando evidencias después: el impacto escala en silencio hasta +40%. Cambios en un vow completo valen para la próxima acción (no recalcula las viejas).'
        });

        let title = existing?.title || '';
        let inscription = existing?.inscription || '';
        let imagePath = existing?.imagePath || '';
        let cols = existing?.cols || 5;
        let rows = existing?.rows || 10;
        const selectedSchools = new Set(Array.isArray(existing?.schools) ? existing.schools : []);
        const selectedDomains = new Set(Array.isArray(existing?.domains) ? existing.domains : []);

        const banner = contentEl.createDiv({ cls: 'rpg-vow-banner rpg-vow-banner-modal' });
        const imagePreview = contentEl.createDiv({ cls: 'rpg-boss-image-preview' });

        const refreshBanner = () => {
            banner.empty();
            banner.createDiv({ cls: 'rpg-vow-banner-title', text: title.trim() || 'Título del vow' });
            banner.createDiv({
                cls: 'rpg-vow-banner-inscription',
                text: inscription.trim() || 'Creencia / inscripción…'
            });

            imagePreview.empty();
            if (!imagePath) {
                imagePreview.createEl('p', { cls: 'rpg-subtitle', text: 'Sin imagen seleccionada' });
                return;
            }
            const wrap = imagePreview.createDiv({ cls: 'rpg-vow-modal-art' });
            const file = this.app.vault.getAbstractFileByPath(imagePath);
            if (file) {
                const img = wrap.createEl('img', { cls: 'rpg-vault-image' });
                img.src = this.app.vault.adapter.getResourcePath(file.path);
                img.alt = file.name;
            } else {
                wrap.createDiv({ cls: 'rpg-vault-image-placeholder', text: '?' });
            }
            imagePreview.createDiv({
                cls: 'rpg-tome-preview-name',
                text: imagePath.replace(/\\/g, '/').split('/').pop()
            });
        };

        new Setting(contentEl)
            .setName('Título')
            .setDesc('Nombre corto del vow (aparece en el banner)')
            .addText(text => text
                .setPlaceholder('Autocompasión')
                .setValue(title)
                .onChange(value => {
                    title = value;
                    refreshBanner();
                }));

        new Setting(contentEl)
            .setName('Creencia / inscripción')
            .setDesc('La frase de identidad que iluminás con evidencias')
            .addTextArea(text => {
                text.setPlaceholder('Soy una persona…');
                text.setValue(inscription);
                text.inputEl.rows = 3;
                text.onChange(value => {
                    inscription = value;
                    refreshBanner();
                });
            });

        const vowImages = service.listVowImages(this.app);
        new Setting(contentEl)
            .setName('Imagen')
            .setDesc(`Elegí un archivo de ${VOWS_IMAGES_FOLDER}`)
            .addDropdown(dd => {
                dd.addOption('', '— Sin imagen —');
                vowImages.forEach(file => dd.addOption(file.path, file.name));
                if (imagePath && !vowImages.some(f => f.path === imagePath || f.path.replace(/\\/g, '/') === imagePath.replace(/\\/g, '/'))) {
                    const label = imagePath.replace(/\\/g, '/').split('/').pop();
                    dd.addOption(imagePath, `${label} (actual)`);
                }
                dd.setValue(imagePath || '');
                dd.onChange(value => {
                    imagePath = value;
                    refreshBanner();
                });
            });

        new Setting(contentEl)
            .setName('Columnas')
            .addText(text => text
                .setValue(String(cols))
                .onChange(value => {
                    const n = parseInt(value, 10);
                    if (!Number.isNaN(n) && n > 0) cols = n;
                }));

        new Setting(contentEl)
            .setName('Filas')
            .addText(text => text
                .setValue(String(rows))
                .onChange(value => {
                    const n = parseInt(value, 10);
                    if (!Number.isNaN(n) && n > 0) rows = n;
                }));

        contentEl.createEl('h3', { text: 'Estandarte / escuelas' });
        contentEl.createEl('p', {
            cls: 'rpg-subtitle',
            text: 'Al completar la grilla, multiplica quests futuras de las escuelas marcadas. Cero escuelas = no multiplica por escuela.'
        });
        SKILL_TREE_SCHOOLS.forEach(school => {
            new Setting(contentEl)
                .setName(school.name)
                .setDesc(`Quests de ${school.name} reciben el estandarte`)
                .addToggle(toggle => {
                    toggle.setValue(selectedSchools.has(school.id));
                    toggle.onChange(value => {
                        if (value) selectedSchools.add(school.id);
                        else selectedSchools.delete(school.id);
                    });
                });
        });

        contentEl.createEl('h3', { text: 'Estandarte / life domains' });
        contentEl.createEl('p', {
            cls: 'rpg-subtitle',
            text: 'Hábitos y quests de estos dominios reciben XP y daño del estandarte. Un vow completo cuenta una sola vez aunque matchee escuela y dominio.'
        });
        DEFAULT_DOMAINS.forEach(domain => {
            new Setting(contentEl)
                .setName(`${domain.icon} ${domain.name}`)
                .setDesc(`Hábitos/quests de ${domain.name}`)
                .addToggle(toggle => {
                    toggle.setValue(selectedDomains.has(domain.id));
                    toggle.onChange(value => {
                        if (value) selectedDomains.add(domain.id);
                        else selectedDomains.delete(domain.id);
                    });
                });
        });

        refreshBanner();

        new Setting(contentEl)
            .addButton(btn => btn
                .setButtonText('Cancelar')
                .onClick(() => this.close()))
            .addButton(btn => btn
                .setButtonText(this.isEdit ? 'Guardar' : 'Crear')
                .setCta()
                .onClick(async () => {
                    if (!title.trim()) {
                        new Notice('El vow necesita un título.');
                        return;
                    }
                    const schools = Array.from(selectedSchools);
                    const domains = Array.from(selectedDomains);
                    if (this.isEdit) {
                        service.updateVow(this.vowId, { title, inscription, imagePath, cols, rows, schools, domains });
                    } else {
                        service.createVow({ title, inscription, imagePath, cols, rows, schools, domains });
                    }
                    await this.plugin.saveSettings();
                    new Notice(this.isEdit ? 'Vow actualizado' : 'Vow creado');
                    if (this.onSubmit) this.onSubmit();
                    this.close();
                }));
    }

    onClose() { this.contentEl.empty(); }
}

// ============================================================================
// HITO STORY EDITOR + VOW REVEAL HELPERS
// ============================================================================
const HITO_MAX_COUNT = 5;
const AAR_MAX_COUNT = 5;

function normalizeVowIdsList(raw, legacySingle) {
    const ids = [];
    const seen = new Set();
    const push = (v) => {
        const id = String(v || '').trim();
        if (!id || seen.has(id)) return;
        seen.add(id);
        ids.push(id);
    };
    if (Array.isArray(raw)) raw.forEach(push);
    else if (raw != null && String(raw).trim()) push(raw);
    if (legacySingle != null) push(legacySingle);
    return ids;
}

function emptyAccionDraft() {
    return {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        texto: '',
        impacto: 3,
        esfuerzo: 3,
        rapida: false, // prueba en <7 días → boost en score
        elegida: false
    };
}

function emptyAarDraft(n = 1) {
    return {
        n,
        titulo: '',
        intent: '',
        hechos: '',
        gap: '', // gap + por qué (5 Whys) en un solo campo
        acciones: [emptyAccionDraft(), emptyAccionDraft(), emptyAccionDraft()]
    };
}

/** Merge legacy gap${n} + whys${n} into one campo 3. */
function mergeAarGapWhys(gap, whys) {
    const g = (gap || '').trim();
    const w = (whys || '').trim();
    if (!w) return gap || '';
    if (!g) return whys || '';
    if (g.includes(w)) return gap || '';
    return `${g}\n\n${w}`;
}

function scoreAccionDraft(a) {
    const impacto = Math.max(1, Math.min(5, Number(a.impacto) || 3));
    const esfuerzo = Math.max(1, Math.min(5, Number(a.esfuerzo) || 3));
    const rapida = !!a.rapida;
    return impacto * (6 - esfuerzo) * (rapida ? 1.5 : 1);
}

function readAarsFromFrontmatter(fm) {
    const aars = [];
    for (let n = 1; n <= AAR_MAX_COUNT; n++) {
        const titulo = fm[`evento${n}`] != null ? String(fm[`evento${n}`]) : '';
        const intent = fm[`intent${n}`] != null ? String(fm[`intent${n}`]) : '';
        const hechos = fm[`hechos${n}`] != null ? String(fm[`hechos${n}`]) : '';
        const gapRaw = fm[`gap${n}`] != null ? String(fm[`gap${n}`]) : '';
        const whysRaw = fm[`whys${n}`] != null ? String(fm[`whys${n}`]) : '';
        const gap = mergeAarGapWhys(gapRaw, whysRaw);
        const inm = fm[`accion_inm${n}`] != null ? String(fm[`accion_inm${n}`]) : '';
        const sis = fm[`accion_sis${n}`] != null ? String(fm[`accion_sis${n}`]) : '';
        const parking = fm[`accion_parking${n}`] != null ? String(fm[`accion_parking${n}`]) : '';
        if (n === 1 || titulo.trim() || intent.trim() || hechos.trim() || gap.trim() || inm.trim() || sis.trim()) {
            const acciones = [];
            if (inm.trim()) {
                acciones.push({
                    id: `a-inm-${n}`,
                    texto: inm,
                    impacto: 5,
                    esfuerzo: 2,
                    rapida: true,
                    elegida: true,
                    tipo: 'inmediata'
                });
            }
            if (sis.trim()) {
                acciones.push({
                    id: `a-sis-${n}`,
                    texto: sis,
                    impacto: 5,
                    esfuerzo: 3,
                    rapida: false,
                    elegida: true,
                    tipo: 'sistematica'
                });
            }
            parking.split('\n').map(s => s.trim()).filter(Boolean).forEach((texto, i) => {
                acciones.push({
                    id: `a-park-${n}-${i}`,
                    texto,
                    impacto: 3,
                    esfuerzo: 3,
                    rapida: false,
                    elegida: false
                });
            });
            while (acciones.length < 2) acciones.push(emptyAccionDraft());
            aars.push({ n, titulo, intent, hechos, gap, acciones });
        }
    }
    if (aars.length === 0) aars.push(emptyAarDraft(1));
    return aars;
}

function emptyHitoDraft(n = 1) {
    return {
        n,
        paso: '', // legacy alias: qué pasó / qué logré
        logre: '',
        influi: '',
        bien: '',
        mejorar: '',
        proxima: '',
        vowIds: []
    };
}

function readHitosFromFrontmatter(fm) {
    const hitos = [];
    for (let n = 1; n <= HITO_MAX_COUNT; n++) {
        const paso = fm[`hito${n}`] != null ? String(fm[`hito${n}`]) : '';
        const logre = fm[`logre${n}`] != null ? String(fm[`logre${n}`]) : '';
        const influi = fm[`influi${n}`] != null ? String(fm[`influi${n}`]) : '';
        const bien = fm[`bien${n}`] != null
            ? String(fm[`bien${n}`])
            : (fm[`logro${n}`] != null ? String(fm[`logro${n}`]) : '');
        const mejorar = fm[`mejorar${n}`] != null ? String(fm[`mejorar${n}`]) : '';
        const proxima = fm[`proxima${n}`] != null ? String(fm[`proxima${n}`]) : '';
        const vowIds = normalizeVowIdsList(fm[`vowIds${n}`], fm[`vowId${n}`]);
        const logreFinal = (logre || paso || '').trim() ? (logre || paso) : '';
        const influiFinal = (influi || bien || '').trim() ? (influi || bien) : '';
        if (n === 1 || logreFinal || influiFinal || paso.trim() || bien.trim() || mejorar.trim() || proxima.trim() || vowIds.length) {
            hitos.push({
                n,
                paso: logreFinal || paso,
                logre: logreFinal || paso,
                influi: influiFinal,
                bien: influiFinal || bien,
                mejorar,
                proxima,
                vowIds
            });
        }
    }
    if (hitos.length === 0) hitos.push(emptyHitoDraft(1));
    return hitos;
}

function renderVowGridEl(parentEl, vow, service, { highlightIndex = -1, app: appRef = null } = {}) {
    const cols = Math.max(1, Number(vow.cols) || 5);
    const rows = Math.max(1, Number(vow.rows) || 10);
    const target = cols * rows;
    const revealed = service.gridRevealedCount(vow);
    const grains = Array.isArray(vow.grains) ? vow.grains : [];
    const obsidianApp = appRef || (typeof app !== 'undefined' ? app : null);

    const stage = parentEl.createDiv({ cls: 'rpg-vow-stage-art rpg-vow-reveal-stage' });
    const canvas = stage.createDiv({ cls: 'rpg-vow-canvas rpg-vow-reveal-canvas' });
    canvas.style.setProperty('--vow-cols', String(cols));
    canvas.style.setProperty('--vow-rows', String(rows));

    if (obsidianApp && vow.imagePath) {
        renderVaultImageInModal(obsidianApp, canvas, vow.imagePath, {
            className: 'rpg-vow-art-wrap',
            placeholder: '🕯️'
        });
    } else {
        canvas.createDiv({ cls: 'rpg-vault-image-placeholder', text: '🕯️' });
    }

    const grid = canvas.createDiv({ cls: 'rpg-vow-grid' });
    for (let i = 0; i < target; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const isRevealed = i < revealed;
        const grain = isRevealed ? grains[i] : null;
        const just = i === highlightIndex;
        const cell = grid.createDiv({
            cls: `rpg-vow-cell ${isRevealed ? 'revealed' : 'hidden'}${just ? ' just-revealed' : ''}`,
            attr: {
                style: `left:${(col / cols) * 100}%;top:${(row / rows) * 100}%;width:${100 / cols}%;height:${100 / rows}%;`,
                title: grain
                    ? `${grain.date || '?'} — ${grain.experience || ''}`
                    : `Celda ${i + 1}`
            }
        });
        if (just) {
            // Start covered so the reveal animation peels open onto the image
            cell.classList.remove('revealed');
            cell.classList.add('hidden');
            window.setTimeout(() => {
                cell.classList.remove('hidden');
                cell.classList.add('revealed', 'just-revealed-play');
            }, 40);
        }
    }
    return stage;
}

async function linkHitoExperienceToVow(plugin, {
    file,
    date,
    hitoIndex,
    experience,
    vowId,
    existingVowIds = []
}) {
    const service = new VowService(plugin);
    const text = String(experience || '').trim();
    if (!vowId) throw new Error('Creá un vow primero en Hero → Vows.');
    if (!text) throw new Error('La experiencia del hito está vacía');

    const linked = normalizeVowIdsList(existingVowIds);
    if (linked.some(id => String(id) === String(vowId))) {
        throw new Error('Este hito ya está vinculado a este vow');
    }
    if (service.hasGrainMatching(vowId, { date, experience: text })) {
        throw new Error('Este hito ya está vinculado a este vow');
    }

    service.addGrain(vowId, { date, experience: text });
    await plugin.saveSettings();

    const nextIds = [...linked, String(vowId)];
    if (file) {
        await plugin.app.fileManager.processFrontMatter(file, (frontmatter) => {
            frontmatter[`vowIds${hitoIndex}`] = nextIds;
            frontmatter[`vowId${hitoIndex}`] = vowId;
        });
    }

    const vow = service.getVow(vowId);
    const highlightIndex = Math.max(0, service.gridRevealedCount(vow) - 1);
    plugin.refreshViews?.();
    return { vow, highlightIndex, vowIds: nextIds };
}

class HitoStoryEditorModal extends Modal {
    constructor(app, plugin) {
        super(app);
        this.plugin = plugin;
        this.openIndex = 0;
        this.aarOpenIndex = 0;
        this.step = 'aar'; // aar | hito
        this.screen = 'edit'; // edit | pick | reveal
        this.pickHitoIndex = 0;
        this.revealPayload = null;
        this.aars = [emptyAarDraft(1)];
        this.hitos = [emptyHitoDraft(1)];
        this.file = null;
        this.date = new Date().toISOString().slice(0, 10);
        this.dirty = false;
    }

    getActiveDailyMeta() {
        const file = this.app.workspace.getActiveFile();
        if (!file) return { file: null, cache: null, date: new Date().toISOString().slice(0, 10) };
        const cache = this.app.metadataCache.getFileCache(file);
        const base = file.basename || '';
        const dateMatch = base.match(/^(\d{4}-\d{2}-\d{2})/);
        return {
            file,
            cache,
            date: dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10)
        };
    }

    applyModalChrome() {
        this.modalEl.addClass('rpg-hito-editor-modal');
        // Hide Obsidian's default × — we keep a single close in the footer.
        const defaultClose = this.modalEl.querySelector('.modal-close-button');
        if (defaultClose) defaultClose.addClass('rpg-hito-hide-default-close');

        const container = this.modalEl.closest('.modal-container');
        if (container && !this._backdropBound) {
            this._backdropBound = true;
            this._onBackdropClick = (e) => {
                if (e.target === container) {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                }
            };
            container.addEventListener('click', this._onBackdropClick, true);
        }
    }

    requestClose() {
        if (!this.dirty) {
            super.close();
            return;
        }
        new ConfirmUnsavedHitoEditorModal(this.app, {
            onDiscard: () => {
                this.dirty = false;
                super.close();
            },
            onSave: async () => {
                const ok = await this.saveToNote();
                if (ok) super.close();
            }
        }).open();
    }

    close() {
        this.requestClose();
    }

    onOpen() {
        const { file, cache, date } = this.getActiveDailyMeta();
        this.file = file;
        this.date = date;
        const fm = cache?.frontmatter || {};
        this.aars = readAarsFromFrontmatter(fm);
        this.hitos = readHitosFromFrontmatter(fm);
        this.openIndex = 0;
        this.aarOpenIndex = 0;
        this.step = 'aar';
        this.screen = 'edit';
        this.applyModalChrome();
        this.render();
    }

    onClose() {
        const container = this.modalEl?.closest('.modal-container');
        if (container && this._onBackdropClick) {
            container.removeEventListener('click', this._onBackdropClick, true);
            this._backdropBound = false;
            this._onBackdropClick = null;
        }
        this.contentEl.empty();
        this.modalEl.removeClass('rpg-hito-editor-modal');
    }

    removeHitoAt(idx) {
        if (this.hitos.length <= 1) {
            this.hitos[0] = emptyHitoDraft(1);
            this.openIndex = 0;
            this.dirty = true;
            this.render();
            return;
        }
        this.hitos.splice(idx, 1);
        this.renumberHitos();
        this.openIndex = Math.min(idx, this.hitos.length - 1);
        this.dirty = true;
        this.render();
    }

    removeAarAt(idx) {
        if (this.aars.length <= 1) {
            this.aars[0] = emptyAarDraft(1);
            this.aarOpenIndex = 0;
            this.dirty = true;
            this.render();
            return;
        }
        this.aars.splice(idx, 1);
        this.renumberAars();
        this.aarOpenIndex = Math.min(idx, this.aars.length - 1);
        this.dirty = true;
        this.render();
    }

    renumberHitos() {
        this.hitos.forEach((h, i) => { h.n = i + 1; });
    }

    renumberAars() {
        this.aars.forEach((a, i) => { a.n = i + 1; });
    }

    pickElegidasAcciones(acciones) {
        const elegidas = (acciones || []).filter(a => a.elegida && String(a.texto || '').trim());
        const ranked = [...elegidas].sort((a, b) => scoreAccionDraft(b) - scoreAccionDraft(a));
        const inm = ranked[0] || null;
        const sis = ranked[1] || null;
        const parking = (acciones || [])
            .filter(a => !a.elegida && String(a.texto || '').trim())
            .map(a => String(a.texto).trim());
        return { inm, sis, parking };
    }

    async saveToNote() {
        if (!this.file) {
            new Notice('Abrí una nota diaria (YYYY-MM-DD) primero.');
            return false;
        }
        this.renumberHitos();
        this.renumberAars();
        await this.app.fileManager.processFrontMatter(this.file, (fm) => {
            for (let n = 1; n <= HITO_MAX_COUNT; n++) {
                delete fm[`hito${n}`];
                delete fm[`bien${n}`];
                delete fm[`mejorar${n}`];
                delete fm[`proxima${n}`];
                delete fm[`vowIds${n}`];
                delete fm[`vowId${n}`];
                delete fm[`logro${n}`];
                delete fm[`logre${n}`];
                delete fm[`influi${n}`];
            }
            for (let n = 1; n <= AAR_MAX_COUNT; n++) {
                delete fm[`evento${n}`];
                delete fm[`fecha_aar${n}`];
                delete fm[`intent${n}`];
                delete fm[`hechos${n}`];
                delete fm[`gap${n}`];
                delete fm[`whys${n}`];
                delete fm[`accion_inm${n}`];
                delete fm[`accion_sis${n}`];
                delete fm[`accion_parking${n}`];
            }
            this.aars.forEach((aar) => {
                const n = aar.n;
                const { inm, sis, parking } = this.pickElegidasAcciones(aar.acciones);
                fm[`evento${n}`] = aar.titulo || '';
                fm[`fecha_aar${n}`] = this.date || '';
                fm[`intent${n}`] = aar.intent || '';
                fm[`hechos${n}`] = aar.hechos || '';
                fm[`gap${n}`] = aar.gap || '';
                // whys${n} queda borrado arriba: campo 3 unificado en gap
                fm[`accion_inm${n}`] = inm ? String(inm.texto || '').trim() : '';
                fm[`accion_sis${n}`] = sis && sis !== inm ? String(sis.texto || '').trim() : '';
                if (parking.length) fm[`accion_parking${n}`] = parking.join('\n');
            });
            this.hitos.forEach((h) => {
                const n = h.n;
                const logre = (h.logre || h.paso || '').trim();
                const influi = (h.influi || h.bien || '').trim();
                fm[`logre${n}`] = logre;
                fm[`influi${n}`] = influi;
                // Compat: hito/bien siguen llenos para dataview viejo
                fm[`hito${n}`] = logre;
                fm[`bien${n}`] = influi;
                const ids = normalizeVowIdsList(h.vowIds);
                if (ids.length) {
                    fm[`vowIds${n}`] = ids;
                    fm[`vowId${n}`] = ids[ids.length - 1];
                }
            });
        });
        this.dirty = false;
        new Notice('After Review + hitos guardados en el diario');
        return true;
    }

    render() {
        const { contentEl } = this;
        contentEl.empty();
        contentEl.addClass('rpg-hito-editor-body');

        if (this.screen === 'pick') {
            this.renderPickVow();
            return;
        }
        if (this.screen === 'reveal') {
            this.renderReveal();
            return;
        }
        if (this.step === 'aar') {
            this.renderAarStep();
            return;
        }
        this.renderHitoStep();
    }

    renderTopBar(title) {
        const bar = this.contentEl.createDiv({ cls: 'rpg-hito-editor-top' });
        bar.createEl('h2', { text: title, cls: 'rpg-hito-editor-title' });
        return bar;
    }

    renderBottomBar({ showSave = true, closeLabel = 'Cerrar' } = {}) {
        const bar = this.contentEl.createDiv({ cls: 'rpg-hito-editor-bottom' });
        const closeBtn = bar.createEl('button', { text: closeLabel, cls: 'rpg-btn secondary' });
        closeBtn.onclick = () => this.close();
        if (showSave) {
            const saveBtn = bar.createEl('button', { text: 'Guardar', cls: 'rpg-btn' });
            saveBtn.onclick = async () => { await this.saveToNote(); };
        }
        return bar;
    }

    renderStepPills(active) {
        const row = this.contentEl.createDiv({ cls: 'rpg-hito-step-pills' });
        const aarPill = row.createEl('button', {
            text: '1 · After Review',
            cls: `rpg-btn secondary rpg-hito-step-pill${active === 'aar' ? ' is-active' : ''}`
        });
        aarPill.onclick = () => {
            this.step = 'aar';
            this.render();
        };
        const hitoPill = row.createEl('button', {
            text: '2 · Hito',
            cls: `rpg-btn secondary rpg-hito-step-pill${active === 'hito' ? ' is-active' : ''}`
        });
        hitoPill.onclick = () => {
            this.step = 'hito';
            this.render();
        };
        return row;
    }

    /** Re-render without jumping the AAR/hito list scroll to the top. */
    renderKeepingListScroll() {
        const list = this.contentEl.querySelector('.rpg-hito-editor-list');
        const top = list ? list.scrollTop : 0;
        this.render();
        const next = this.contentEl.querySelector('.rpg-hito-editor-list');
        if (next) next.scrollTop = top;
    }

    renderScoreRow(parent, accion) {
        const row = parent.createDiv({ cls: 'rpg-aar-score-row' });
        const mk = (label, key) => {
            const col = row.createDiv({ cls: 'rpg-aar-score-col' });
            const labelEl = col.createSpan({
                cls: 'rpg-aar-score-label',
                text: `${label}: ${accion[key]}`
            });
            const btns = col.createDiv({ cls: 'rpg-aar-score-btns' });
            const buttons = [];
            for (let n = 1; n <= 5; n++) {
                const b = btns.createEl('button', {
                    text: String(n),
                    cls: `rpg-btn secondary rpg-aar-score-btn${accion[key] === n ? ' is-active' : ''}`,
                    attr: { type: 'button' }
                });
                buttons.push(b);
                b.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    accion[key] = n;
                    this.dirty = true;
                    // Update in place — full render() was scrolling the list to the top.
                    labelEl.setText(`${label}: ${n}`);
                    buttons.forEach((btn, i) => {
                        btn.toggleClass('is-active', i + 1 === n);
                    });
                };
            }
        };
        mk('Impacto', 'impacto');
        mk('Esfuerzo', 'esfuerzo');

        const rapidaCol = row.createDiv({ cls: 'rpg-aar-score-col' });
        const rapidaBtn = rapidaCol.createEl('button', {
            text: '<7d',
            cls: `rpg-btn secondary rpg-aar-rapida-btn${accion.rapida ? ' is-active' : ''}`,
            attr: {
                type: 'button',
                title: 'Prueba en menos de 7 días · ×1.5 en prioridad'
            }
        });
        rapidaBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            accion.rapida = !accion.rapida;
            this.dirty = true;
            rapidaBtn.toggleClass('is-active', !!accion.rapida);
        };

        return row;
    }

    renderAarStep() {
        this.renderTopBar('After Action Review');
        this.renderStepPills('aar');
        this.contentEl.createEl('p', {
            cls: 'rpg-modal-subtitle',
            text: this.file
                ? `Fecha AAR automática: ${this.date}`
                : 'Abrí una nota diaria para poder guardar.'
        });

        const list = this.contentEl.createDiv({ cls: 'rpg-hito-editor-list rpg-hito-accordion-group' });
        this.aars.forEach((aar, idx) => {
            const isOpen = idx === this.aarOpenIndex;
            const card = list.createDiv({
                cls: `rpg-hito-editor-card rpg-hito-accordion-item${isOpen ? ' is-open' : ''}`
            });

            const head = card.createDiv({ cls: 'rpg-hito-accordion-header' });
            const titleRow = head.createDiv({
                cls: 'rpg-hito-accordion-title',
                attr: {
                    role: 'button',
                    tabindex: '0',
                    'aria-expanded': isOpen ? 'true' : 'false'
                }
            });

            const preview = (aar.titulo || '').trim();
            const aarTitleLabel = preview
                ? `Evento ${aar.n} · ${preview.slice(0, 48)}${preview.length > 48 ? '…' : ''}`
                : `Evento ${aar.n}`;

            const delBtn = titleRow.createEl('button', {
                cls: 'rpg-hito-icon-btn rpg-hito-trash-btn',
                attr: {
                    type: 'button',
                    title: 'Borrar evento',
                    'aria-label': `Borrar evento ${aar.n}`
                }
            });
            IbmIcons.mount(delBtn, 'trashCan', { size: 16, className: 'rpg-hito-icon' });
            delBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                new ConfirmDeleteHitoModal(this.app, {
                    hitoLabel: aarTitleLabel,
                    clearOnly: this.aars.length <= 1,
                    entityName: 'evento',
                    onConfirm: () => this.removeAarAt(idx)
                }).open();
            });

            const titleText = titleRow.createDiv({ cls: 'rpg-hito-accordion-title-text' });
            const headerLabelEl = titleText.createDiv({
                cls: 'rpg-hito-accordion-label',
                text: aarTitleLabel
            });

            const chevronWrap = titleRow.createDiv({ cls: 'rpg-hito-accordion-chevron' });
            IbmIcons.mount(chevronWrap, isOpen ? 'chevronUp' : 'chevronDown', {
                size: 16,
                className: 'rpg-hito-icon'
            });

            const toggle = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                // Never toggle while typing in a field inside the card
                const t = e?.target;
                if (t && (t.closest?.('input, textarea, button, .rpg-hito-icon-btn') ||
                    t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON')) {
                    return;
                }
                this.aarOpenIndex = isOpen ? -1 : idx;
                this.render();
            };
            titleRow.addEventListener('click', toggle);
            titleRow.addEventListener('keydown', (e) => {
                if (e.target !== titleRow) return;
                if (e.key === 'Enter' || e.key === ' ') toggle(e);
            });

            if (!isOpen) return;

            const body = card.createDiv({ cls: 'rpg-hito-editor-card-body' });
            body.createDiv({
                cls: 'rpg-modal-subtitle',
                text: `Fecha ${this.date} (automática)`
            });

            const syncHeaderTitle = (raw) => {
                const preview = String(raw || '').trim();
                headerLabelEl.setText(
                    preview
                        ? `Evento ${aar.n} · ${preview.slice(0, 48)}${preview.length > 48 ? '…' : ''}`
                        : `Evento ${aar.n}`
                );
            };

            body.createDiv({ cls: 'rpg-hito-field-label', text: 'Nombre del evento' });
            const titleInput = body.createEl('input', {
                cls: 'rpg-hito-input rpg-aar-evento-title',
                attr: {
                    type: 'text',
                    spellcheck: 'true',
                    placeholder: 'Cita, pitch, lanzamiento…'
                }
            });
            titleInput.value = aar.titulo || '';
            titleInput.oninput = () => {
                aar.titulo = titleInput.value;
                this.dirty = true;
                syncHeaderTitle(titleInput.value);
            };

            const field = (label, key, rows, placeholder) => {
                body.createDiv({ cls: 'rpg-hito-field-label', text: label });
                const el = body.createEl('textarea', {
                    cls: 'rpg-hito-textarea',
                    attr: { spellcheck: 'true', rows: String(rows), placeholder }
                });
                el.value = aar[key] || '';
                el.oninput = () => {
                    aar[key] = el.value;
                    this.dirty = true;
                };
            };

            field('1. ¿Qué pretendíamos lograr?', 'intent', 3, 'Estrategia, objetivos, criterio de éxito');
            field('2. ¿Qué pasó en realidad?', 'hechos', 4, 'Hechos y evidencias · no la novela');
            field(
                '3. Gap y por qué (intent vs hechos · 5 Whys)',
                'gap',
                7,
                '¿Cuál fue la diferencia?\n1. …\n2. …\nRaíz accionable:'
            );

            body.createDiv({
                cls: 'rpg-hito-field-label',
                text: '4. ¿Qué haremos la próxima vez?'
            });
            body.createDiv({
                cls: 'rpg-modal-subtitle',
                text: 'Impacto × esfuerzo × <7d · elegí máximo 2'
            });

            if (!Array.isArray(aar.acciones) || aar.acciones.length === 0) {
                aar.acciones = [emptyAccionDraft()];
            }

            const elegidasCount = aar.acciones.filter(a => a.elegida).length;

            aar.acciones.forEach((accion, accionIdx) => {
                const box = body.createDiv({
                    cls: `rpg-aar-accion-card${accion.elegida ? ' is-chosen' : ''}`
                });
                const area = box.createEl('textarea', {
                    cls: 'rpg-hito-textarea rpg-aar-accion-texto',
                    attr: {
                        spellcheck: 'true',
                        rows: '1',
                        placeholder: 'Acción concreta…'
                    }
                });
                area.value = accion.texto || '';
                area.oninput = () => {
                    accion.texto = area.value;
                    this.dirty = true;
                };
                const scoreRow = this.renderScoreRow(box, accion);
                const chooseWrap = scoreRow.createDiv({ cls: 'rpg-aar-accion-choose' });
                const delAccionBtn = chooseWrap.createEl('button', {
                    cls: 'rpg-hito-icon-btn rpg-hito-trash-btn',
                    attr: {
                        type: 'button',
                        title: 'Borrar acción',
                        'aria-label': 'Borrar acción'
                    }
                });
                IbmIcons.mount(delAccionBtn, 'trashCan', { size: 14, className: 'rpg-hito-icon' });
                delAccionBtn.onclick = () => {
                    if (aar.acciones.length <= 1) {
                        aar.acciones[0] = emptyAccionDraft();
                    } else {
                        aar.acciones.splice(accionIdx, 1);
                    }
                    this.dirty = true;
                    this.renderKeepingListScroll();
                };
                const chooseBtn = chooseWrap.createEl('button', {
                    text: accion.elegida ? '✓' : 'Elegir',
                    cls: `rpg-btn secondary rpg-aar-elegir-btn${accion.elegida ? ' is-active' : ''}`,
                    attr: {
                        type: 'button',
                        title: accion.elegida
                            ? 'Elegida · se guarda como compromiso (máx. 2)'
                            : 'Elegir como compromiso (máx. 2). El resto va a parking.'
                    }
                });
                chooseBtn.onclick = () => {
                    if (!accion.elegida && elegidasCount >= 2) {
                        new Notice('Máximo 2 acciones por evento');
                        return;
                    }
                    accion.elegida = !accion.elegida;
                    this.dirty = true;
                    this.renderKeepingListScroll();
                };
            });

            const addAccionRow = body.createDiv({ cls: 'rpg-hito-editor-card-actions' });
            const addAccionBtn = addAccionRow.createEl('button', {
                text: '+ Acción',
                cls: 'rpg-btn secondary',
                attr: { type: 'button' }
            });
            addAccionBtn.onclick = () => {
                aar.acciones.push(emptyAccionDraft());
                this.dirty = true;
                this.renderKeepingListScroll();
            };
        });

        const addRow = this.contentEl.createDiv({ cls: 'rpg-hito-editor-add-row' });
        const addBtn = addRow.createEl('button', {
            text: '+ Evento',
            cls: 'rpg-btn secondary'
        });
        addBtn.disabled = this.aars.length >= AAR_MAX_COUNT;
        addBtn.onclick = () => {
            if (this.aars.length >= AAR_MAX_COUNT) return;
            this.aars.push(emptyAarDraft(this.aars.length + 1));
            this.renumberAars();
            this.aarOpenIndex = this.aars.length - 1;
            this.dirty = true;
            this.render();
        };
        addRow.createSpan({
            cls: 'rpg-modal-subtitle',
            text: `${this.aars.length}/${AAR_MAX_COUNT}`
        });

        const bottom = this.renderBottomBar({ showSave: false });
        const nextBtn = bottom.createEl('button', {
            text: 'Siguiente · Hito',
            cls: 'rpg-btn'
        });
        nextBtn.onclick = () => {
            this.step = 'hito';
            this.render();
        };
    }

    renderHitoStep() {
        const service = new VowService(this.plugin);
        this.renderTopBar('Hito · reconocer');
        this.renderStepPills('hito');
        this.contentEl.createEl('p', {
            cls: 'rpg-modal-subtitle',
            text: this.file ? this.date : 'Abrí una nota diaria para poder guardar.'
        });

        const list = this.contentEl.createDiv({ cls: 'rpg-hito-editor-list rpg-hito-accordion-group' });
        this.hitos.forEach((hito, idx) => {
            const isOpen = idx === this.openIndex;
            const card = list.createDiv({
                cls: `rpg-hito-editor-card rpg-hito-accordion-item${isOpen ? ' is-open' : ''}`
            });

            const head = card.createDiv({ cls: 'rpg-hito-accordion-header' });
            const titleRow = head.createDiv({
                cls: 'rpg-hito-accordion-title',
                attr: {
                    role: 'button',
                    tabindex: '0',
                    'aria-expanded': isOpen ? 'true' : 'false'
                }
            });

            const preview = (hito.logre || hito.paso || '').trim();
            const hitoTitleLabel = preview
                ? `Hito ${hito.n} · ${preview.slice(0, 48)}${preview.length > 48 ? '…' : ''}`
                : `Hito ${hito.n}`;

            const delBtn = titleRow.createEl('button', {
                cls: 'rpg-hito-icon-btn rpg-hito-trash-btn',
                attr: {
                    type: 'button',
                    title: 'Borrar hito',
                    'aria-label': `Borrar hito ${hito.n}`
                }
            });
            IbmIcons.mount(delBtn, 'trashCan', { size: 16, className: 'rpg-hito-icon' });
            delBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                new ConfirmDeleteHitoModal(this.app, {
                    hitoLabel: hitoTitleLabel,
                    clearOnly: this.hitos.length <= 1,
                    entityName: 'hito',
                    onConfirm: () => this.removeHitoAt(idx)
                }).open();
            });

            const titleText = titleRow.createDiv({ cls: 'rpg-hito-accordion-title-text' });
            const hitoHeaderLabelEl = titleText.createDiv({
                cls: 'rpg-hito-accordion-label',
                text: hitoTitleLabel
            });
            if (hito.vowIds?.length) {
                const pills = titleText.createDiv({ cls: 'rpg-hito-accordion-pills' });
                hito.vowIds.forEach(id => {
                    const vow = service.getVow(id);
                    pills.createSpan({
                        cls: 'rpg-hito-vow-pill',
                        text: vow ? vow.title : id
                    });
                });
            }
            const chevronWrap = titleRow.createDiv({ cls: 'rpg-hito-accordion-chevron' });
            IbmIcons.mount(chevronWrap, isOpen ? 'chevronUp' : 'chevronDown', {
                size: 16,
                className: 'rpg-hito-icon'
            });

            const toggle = (e) => {
                if (e) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                const t = e?.target;
                if (t && (t.closest?.('input, textarea, button, .rpg-hito-icon-btn') ||
                    t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON')) {
                    return;
                }
                this.openIndex = isOpen ? -1 : idx;
                this.render();
            };
            titleRow.addEventListener('click', toggle);
            titleRow.addEventListener('keydown', (e) => {
                if (e.target !== titleRow) return;
                if (e.key === 'Enter' || e.key === ' ') toggle(e);
            });

            if (!isOpen) return;

            const body = card.createDiv({ cls: 'rpg-hito-editor-card-body' });

            body.createDiv({ cls: 'rpg-hito-field-label', text: '1. ¿Qué logré?' });
            const logreArea = body.createEl('textarea', {
                cls: 'rpg-hito-textarea',
                attr: { spellcheck: 'true', rows: '3', placeholder: 'Logro concreto…' }
            });
            logreArea.value = hito.logre || hito.paso || '';
            logreArea.oninput = () => {
                hito.logre = logreArea.value;
                hito.paso = logreArea.value;
                this.dirty = true;
                const preview = logreArea.value.trim();
                hitoHeaderLabelEl.setText(
                    preview
                        ? `Hito ${hito.n} · ${preview.slice(0, 48)}${preview.length > 48 ? '…' : ''}`
                        : `Hito ${hito.n}`
                );
            };

            body.createDiv({ cls: 'rpg-hito-field-label', text: '2. ¿Cómo influí en ello?' });
            const influiArea = body.createEl('textarea', {
                cls: 'rpg-hito-textarea',
                attr: { spellcheck: 'true', rows: '3', placeholder: 'Tu influencia / gesto…' }
            });
            influiArea.value = hito.influi || hito.bien || '';
            influiArea.oninput = () => {
                hito.influi = influiArea.value;
                hito.bien = influiArea.value;
                this.dirty = true;
            };

            const vowRow = body.createDiv({ cls: 'rpg-hito-editor-card-actions' });
            const linkBtn = vowRow.createEl('button', {
                text: 'Vincular a vow',
                cls: 'rpg-btn secondary',
                attr: { type: 'button' }
            });
            linkBtn.onclick = () => {
                const experience = (hito.logre || hito.paso || '').trim();
                if (!experience) {
                    new Notice('Escribí «Qué logré» antes de vincular');
                    return;
                }
                this.pickHitoIndex = idx;
                this.screen = 'pick';
                this.render();
            };
        });

        const addRow = this.contentEl.createDiv({ cls: 'rpg-hito-editor-add-row' });
        const addBtn = addRow.createEl('button', {
            text: '+ Hito',
            cls: 'rpg-btn secondary'
        });
        addBtn.disabled = this.hitos.length >= HITO_MAX_COUNT;
        addBtn.onclick = () => {
            if (this.hitos.length >= HITO_MAX_COUNT) return;
            this.hitos.push(emptyHitoDraft(this.hitos.length + 1));
            this.renumberHitos();
            this.openIndex = this.hitos.length - 1;
            this.dirty = true;
            this.render();
        };
        addRow.createSpan({
            cls: 'rpg-modal-subtitle',
            text: `${this.hitos.length}/${HITO_MAX_COUNT}`
        });

        const bottom = this.renderBottomBar({ showSave: true });
        const backBtn = bottom.createEl('button', {
            text: 'Volver al AAR',
            cls: 'rpg-btn secondary'
        });
        // Move back before close/save visually: prepend by reordering
        bottom.insertBefore(backBtn, bottom.firstChild);
        backBtn.onclick = () => {
            this.step = 'aar';
            this.render();
        };
    }

    renderPickVow() {
        const service = new VowService(this.plugin);
        const vows = service.listVows();
        const hito = this.hitos[this.pickHitoIndex];
        const experience = (hito?.logre || hito?.paso || '').trim();
        this.renderTopBar('Vincular a vow');
        this.contentEl.createEl('p', {
            cls: 'rpg-modal-subtitle',
            text: experience.slice(0, 180) || 'Sin escena'
        });

        if (hito?.vowIds?.length) {
            const linked = this.contentEl.createDiv({ cls: 'rpg-hito-linked-row' });
            linked.createSpan({ text: 'Ya vinculado: ', cls: 'rpg-modal-subtitle' });
            hito.vowIds.forEach(id => {
                const vow = service.getVow(id);
                linked.createSpan({
                    cls: 'rpg-hito-vow-pill',
                    text: vow ? vow.title : id
                });
            });
        }

        const list = this.contentEl.createDiv({ cls: 'rpg-hito-vow-pick-list' });
        if (vows.length === 0) {
            list.createEl('p', { text: 'No hay vows. Creá uno en Hero → Vows.' });
        } else {
            vows.forEach(v => {
                const already = (hito.vowIds || []).some(id => String(id) === String(v.id));
                const btn = list.createEl('button', {
                    cls: `rpg-btn secondary rpg-hito-vow-pick-btn${already ? ' is-disabled' : ''}`,
                    text: `${v.title} (${service.revealedCount(v)}/${service.targetCells(v)})${already ? ' · ya vinculado' : ''}`,
                    attr: { type: 'button' }
                });
                btn.disabled = already;
                btn.onclick = async () => {
                    try {
                        const result = await linkHitoExperienceToVow(this.plugin, {
                            file: this.file,
                            date: this.date,
                            hitoIndex: hito.n,
                            experience,
                            vowId: v.id,
                            existingVowIds: hito.vowIds
                        });
                        hito.vowIds = result.vowIds;
                        this.dirty = true;
                        this.revealPayload = result;
                        this.screen = 'reveal';
                        this.render();
                    } catch (err) {
                        new Notice(err.message || String(err));
                    }
                };
            });
        }

        const back = this.contentEl.createDiv({ cls: 'rpg-hito-editor-bottom' });
        const backBtn = back.createEl('button', { text: 'Volver', cls: 'rpg-btn secondary' });
        backBtn.onclick = () => {
            this.screen = 'edit';
            this.render();
        };
    }

    renderReveal() {
        const service = new VowService(this.plugin);
        const payload = this.revealPayload;
        const vow = payload?.vow ? service.getVow(payload.vow.id) || payload.vow : null;
        this.renderTopBar(vow ? vow.title : 'Celda revelada');
        this.contentEl.createEl('p', {
            cls: 'rpg-modal-subtitle',
            text: 'Nuevo grano en el grid'
        });
        if (vow) {
            renderVowGridEl(this.contentEl, vow, service, {
                highlightIndex: payload.highlightIndex,
                app: this.app
            });
        }
        const bar = this.contentEl.createDiv({ cls: 'rpg-hito-editor-bottom' });
        const cont = bar.createEl('button', { text: 'Seguir escribiendo', cls: 'rpg-btn' });
        cont.onclick = () => {
            this.revealPayload = null;
            this.screen = 'edit';
            this.render();
        };
    }
}

// ============================================================================
// LINK HITO → VOW MODAL
// ============================================================================

class LinkHitoToVowModal extends Modal {
    constructor(app, plugin) {
        super(app);
        this.plugin = plugin;
        this.screen = 'pick';
        this.revealPayload = null;
        this.hitoIndex = 1;
        this.file = null;
        this.date = new Date().toISOString().slice(0, 10);
        this.fm = {};
    }

    getActiveDailyMeta() {
        const file = this.app.workspace.getActiveFile();
        if (!file) return { file: null, cache: null, date: new Date().toISOString().slice(0, 10) };
        const cache = this.app.metadataCache.getFileCache(file);
        const base = file.basename || '';
        const dateMatch = base.match(/^(\d{4}-\d{2}-\d{2})/);
        return {
            file,
            cache,
            date: dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10)
        };
    }

    onOpen() {
        const { file, cache, date } = this.getActiveDailyMeta();
        this.file = file;
        this.date = date;
        this.fm = cache?.frontmatter || {};
        this.screen = 'pick';
        this.modalEl.addClass('rpg-hito-link-modal');
        this.render();
    }

    onClose() {
        this.contentEl.empty();
        this.modalEl.removeClass('rpg-hito-link-modal');
    }

    readHitoText(idx) {
        const raw = this.fm[`hito${idx}`];
        return raw != null ? String(raw).trim() : '';
    }

    readVowIds(idx) {
        return normalizeVowIdsList(this.fm[`vowIds${idx}`], this.fm[`vowId${idx}`]);
    }

    render() {
        const { contentEl } = this;
        contentEl.empty();
        if (this.screen === 'reveal' && this.revealPayload) {
            const service = new VowService(this.plugin);
            const vow = service.getVow(this.revealPayload.vow.id) || this.revealPayload.vow;
            contentEl.createEl('h2', { text: vow.title || 'Celda revelada' });
            contentEl.createEl('p', { cls: 'rpg-modal-subtitle', text: 'Nuevo grano en el grid' });
            renderVowGridEl(contentEl, vow, service, {
                highlightIndex: this.revealPayload.highlightIndex,
                app: this.app
            });
            new Setting(contentEl).addButton(btn => btn
                .setButtonText('Listo')
                .setCta()
                .onClick(() => this.close()));
            return;
        }

        const service = new VowService(this.plugin);
        const vows = service.listVows();
        contentEl.createEl('h2', { text: 'Vincular hito a vow' });
        contentEl.createEl('p', {
            cls: 'rpg-modal-subtitle',
            text: this.file
                ? `Nota: ${this.file.basename} · fecha ${this.date}`
                : 'Abrí una nota diaria primero.'
        });

        const preview = contentEl.createDiv({ cls: 'rpg-vow-hito-preview' });
        const refreshPreview = () => {
            preview.empty();
            const text = this.readHitoText(this.hitoIndex);
            preview.createEl('strong', { text: `Hito ${this.hitoIndex}:` });
            preview.createEl('p', {
                text: text || '(vacío — escribí el hito en el diario o usá «Cuéntame la historia de hoy»)'
            });
            const ids = this.readVowIds(this.hitoIndex);
            if (ids.length) {
                const row = preview.createDiv({ cls: 'rpg-hito-linked-row' });
                ids.forEach(id => {
                    const vow = service.getVow(id);
                    row.createSpan({
                        cls: 'rpg-hito-vow-pill',
                        text: vow ? vow.title : id
                    });
                });
            }
        };

        new Setting(contentEl)
            .setName('Hito')
            .addDropdown(dd => {
                for (let n = 1; n <= HITO_MAX_COUNT; n++) {
                    const t = this.readHitoText(n);
                    if (n > 1 && !t && !this.readVowIds(n).length) continue;
                    const label = t
                        ? `Hito ${n}: ${t.slice(0, 40)}${t.length > 40 ? '…' : ''}`
                        : `Hito ${n} (vacío)`;
                    dd.addOption(String(n), label);
                }
                dd.setValue(String(this.hitoIndex));
                dd.onChange(value => {
                    this.hitoIndex = parseInt(value, 10) || 1;
                    refreshPreview();
                });
            });

        let vowId = vows[0]?.id || '';
        new Setting(contentEl)
            .setName('Vow')
            .setDesc('Un hito puede ir a varios vows; no al mismo dos veces')
            .addDropdown(dd => {
                if (vows.length === 0) {
                    dd.addOption('', '— No hay vows —');
                } else {
                    vows.forEach(v => {
                        const n = service.revealedCount(v);
                        const target = service.targetCells(v);
                        const already = this.readVowIds(this.hitoIndex).some(id => String(id) === String(v.id));
                        dd.addOption(v.id, `${v.title} (${n}/${target})${already ? ' · ya vinculado' : ''}`);
                    });
                }
                dd.setValue(vowId);
                dd.onChange(value => { vowId = value; });
            });

        refreshPreview();

        new Setting(contentEl)
            .addButton(btn => btn
                .setButtonText('Cancelar')
                .onClick(() => this.close()))
            .addButton(btn => btn
                .setButtonText('Vincular')
                .setCta()
                .onClick(async () => {
                    try {
                        const result = await linkHitoExperienceToVow(this.plugin, {
                            file: this.file,
                            date: this.date,
                            hitoIndex: this.hitoIndex,
                            experience: this.readHitoText(this.hitoIndex),
                            vowId,
                            existingVowIds: this.readVowIds(this.hitoIndex)
                        });
                        this.fm[`vowIds${this.hitoIndex}`] = result.vowIds;
                        this.fm[`vowId${this.hitoIndex}`] = vowId;
                        this.revealPayload = result;
                        this.screen = 'reveal';
                        new Notice(`Grano agregado · Hito ${this.hitoIndex}`);
                        this.render();
                    } catch (err) {
                        new Notice(err.message || String(err));
                    }
                }));
    }
}

// ============================================================================
// BOSS FIGHT MODAL
// ============================================================================
class NewBossFightModal extends Modal {
    constructor(app, plugin, onSubmit, bossId = null) {
        super(app);
        this.plugin = plugin;
        this.onSubmit = onSubmit;
        this.bossId = bossId;
        this.isEdit = !!bossId;
    }

    onOpen() {
        const { contentEl } = this;
        this.plugin.ensureTomesCatalog();
        this.plugin.ensureFlowersCatalog();
        const existing = this.isEdit
            ? (this.plugin.settings.bossFights || []).find(b => String(b.id) === String(this.bossId))
            : null;

        if (this.isEdit && !existing) {
            contentEl.createEl('p', { text: 'Boss no encontrado.' });
            return;
        }

        contentEl.createEl("h2", { text: this.isEdit ? "🐉 Edit Boss Fight" : "🐉 Create Boss Fight" });
        contentEl.createEl("p", {
            cls: 'rpg-modal-subtitle',
            text: this.isEdit
                ? 'Actualiza el boss y su loot de Knowledge (tomo o flor).'
                : 'Turn your big goal into an epic battle!'
        });

        let name = existing?.name || "";
        let description = existing?.description || "";
        let icon = existing?.icon || "🐉";
        let imagePath = existing?.imagePath || "";
        let tier = existing?.tier || 'standard';
        let maxHp = existing?.maxHp || BOSS_TIERS.standard.maxHp;
        let domain = existing?.domain || 'psychologicalWellbeing';
        let tomeId = existing?.tomeId || "";
        let flowerId = existing?.flowerId || "";
        let refreshKnowledgeUI = () => {};

        new Setting(contentEl)
            .setName("Boss Name")
            .setDesc("Give your boss a memorable name")
            .addText(text => text
                .setPlaceholder("The Lazy Dragon")
                .setValue(name)
                .onChange(value => name = value));

        new Setting(contentEl)
            .setName("Description")
            .setDesc("Lo que representa vencer al boss / lo que el tomo revela al desbloquearse")
            .addTextArea(text => {
                text.setPlaceholder("Significa vencer el miedo al rechazo…");
                text.setValue(description);
                text.inputEl.rows = 6;
                text.onChange(value => description = value);
            });

        new Setting(contentEl)
            .setName("Boss Icon")
            .setDesc("Emoji de respaldo si no hay imagen")
            .addText(text => text
                .setValue(icon)
                .onChange(value => icon = value));

        const BOSS_IMAGES_FOLDER = 'RpgImages/bosses';
        const bossImages = this.app.vault.getFiles()
            .filter(file => {
                const p = file.path.replace(/\\/g, '/');
                return p.startsWith(`${BOSS_IMAGES_FOLDER}/`) &&
                    /\.(png|jpe?g|gif|webp|svg)$/i.test(file.name);
            })
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

        const imagePreview = contentEl.createDiv({ cls: 'rpg-boss-image-preview' });
        const refreshImagePreview = () => {
            imagePreview.empty();
            if (!imagePath) {
                imagePreview.createEl('p', { cls: 'rpg-subtitle', text: 'Sin imagen — se usa el emoji' });
                return;
            }
            const wrap = imagePreview.createDiv({ cls: 'rpg-boss-icon' });
            const file = this.app.vault.getAbstractFileByPath(imagePath);
            if (file) {
                const img = wrap.createEl('img', { cls: 'rpg-vault-image' });
                img.src = this.app.vault.adapter.getResourcePath(file.path);
                img.alt = file.name;
            } else {
                wrap.createDiv({ cls: 'rpg-vault-image-placeholder', text: icon || '🐉' });
            }
            imagePreview.createDiv({
                cls: 'rpg-tome-preview-name',
                text: imagePath.replace(/\\/g, '/').split('/').pop()
            });
        };

        new Setting(contentEl)
            .setName("Imagen del boss")
            .setDesc(`Elegí un icono de ${BOSS_IMAGES_FOLDER}`)
            .addDropdown(dd => {
                dd.addOption('', '— Sin imagen (emoji) —');
                bossImages.forEach(file => dd.addOption(file.path, file.name));
                if (imagePath && !bossImages.some(f => f.path === imagePath || f.path.replace(/\\/g, '/') === imagePath.replace(/\\/g, '/'))) {
                    const label = imagePath.replace(/\\/g, '/').split('/').pop();
                    dd.addOption(imagePath, `${label} (actual)`);
                }
                dd.setValue(imagePath || '');
                dd.onChange(value => {
                    imagePath = value;
                    refreshImagePreview();
                });
            });
        refreshImagePreview();

        new Setting(contentEl)
            .setName("Dificultad / HP")
            .setDesc("Soberano = 10000 HP con tomo (encima de Primordial). Primordial = 2000 HP con tomo. Los demás usan flor.")
            .addDropdown(dd => {
                Object.entries(BOSS_TIERS).forEach(([id, info]) => dd.addOption(id, info.label));
                dd.setValue(tier);
                dd.onChange(value => {
                    tier = value;
                    maxHp = BOSS_TIERS[value]?.maxHp || 100;
                    refreshKnowledgeUI();
                });
            });

        new Setting(contentEl)
            .setName("Linked Domain")
            .setDesc("Completing tasks in this domain damages the boss")
            .addDropdown(dd => {
                DEFAULT_DOMAINS.forEach(d => dd.addOption(d.id, `${d.icon} ${d.name}`));
                dd.setValue(domain);
                dd.onChange(value => domain = value);
            });

        // Knowledge picker: tomo (primordial/soberano) o flor (resto)
        const knowledgeCard = contentEl.createDiv({ cls: 'rpg-boss-knowledge' });
        const knowledgeTitle = knowledgeCard.createEl('h3');
        const knowledgeDesc = knowledgeCard.createEl('p', { cls: 'rpg-subtitle' });
        const lootPreview = knowledgeCard.createDiv({ cls: 'rpg-boss-tome-preview' });
        const lootPickerHost = knowledgeCard.createDiv();

        const refreshLootPreview = (kind) => {
            lootPreview.empty();
            const loot = kind === 'flower'
                ? this.plugin.getFlowerById(flowerId)
                : this.plugin.getTomeById(tomeId);
            if (!loot) {
                lootPreview.createEl('p', {
                    cls: 'rpg-subtitle',
                    text: kind === 'flower' ? 'Ninguna flor seleccionada' : 'Ningún tomo seleccionado'
                });
                return;
            }
            const outer = lootPreview.createDiv({ cls: 'rpg-tome-art-outer' });
            const inner = outer.createDiv({ cls: 'rpg-tome-art-inner' });
            const file = this.app.vault.getAbstractFileByPath(loot.flatPath);
            if (file) {
                const img = inner.createEl('img', { cls: 'rpg-tome-flat-img' });
                img.src = this.app.vault.adapter.getResourcePath(file.path);
                img.alt = loot.name;
            } else {
                inner.createDiv({
                    cls: 'rpg-vault-image-placeholder',
                    text: kind === 'flower' ? '🌸' : '📖'
                });
            }
            lootPreview.createDiv({ cls: 'rpg-tome-preview-name', text: loot.name });
        };

        refreshKnowledgeUI = () => {
            const usesTome = bossUsesTome(tier);
            knowledgeTitle.setText(usesTome ? '📖 Knowledge' : '🌸 Knowledge');
            knowledgeDesc.setText(usesTome
                ? 'Bosses primordiales y soberanos llevan tomo. Se desbloquea al derrotarlo. La Description es “Este tomo representa…”.'
                : 'Bosses sin tomo llevan una flor. Se desbloquea al derrotarlo. La Description es “Esta flor representa…”.');
            lootPickerHost.empty();

            if (usesTome) {
                const availableTomes = this.plugin.getAvailableTomesForBoss(existing?.id || null);
                new Setting(lootPickerHost)
                    .setName('Tomo')
                    .setDesc('Flats en RpgImages/Loot/Tomes/Flats')
                    .addDropdown(dd => {
                        dd.addOption('', '— Sin tomo —');
                        availableTomes.forEach(tome => dd.addOption(tome.id, tome.name));
                        dd.setValue(tomeId || '');
                        dd.onChange(value => {
                            tomeId = value;
                            refreshLootPreview('tome');
                        });
                    });
                refreshLootPreview('tome');
            } else {
                const availableFlowers = this.plugin.getAvailableFlowersForBoss(existing?.id || null);
                new Setting(lootPickerHost)
                    .setName('Flor')
                    .setDesc('Sprites en RpgImages/Loot/Flowers')
                    .addDropdown(dd => {
                        dd.addOption('', '— Sin flor —');
                        availableFlowers.forEach(flower => dd.addOption(flower.id, flower.name));
                        dd.setValue(flowerId || '');
                        dd.onChange(value => {
                            flowerId = value;
                            refreshLootPreview('flower');
                        });
                    });
                refreshLootPreview('flower');
            }
        };

        refreshKnowledgeUI();

        if (!this.isEdit) {
            // Boss templates (create only)
            contentEl.createEl('h4', { text: '📋 Or choose a template:' });
            const templateGrid = contentEl.createDiv({ cls: 'rpg-boss-template-grid' });

            BOSS_TEMPLATES.forEach(template => {
                const templateBtn = templateGrid.createDiv({ cls: 'rpg-boss-template' });
                templateBtn.createDiv({ text: template.name });
                templateBtn.createDiv({ text: template.desc, cls: 'rpg-boss-template-desc' });

                templateBtn.onclick = () => {
                    name = template.name;
                    description = template.desc;
                    maxHp = template.baseHp;
                    domain = template.domain;
                    tier = Object.entries(BOSS_TIERS).find(([, info]) => info.maxHp === template.baseHp)?.[0] || 'standard';

                    contentEl.querySelectorAll('input').forEach((input, idx) => {
                        if (idx === 0) input.value = name;
                        if (idx === 1) input.value = description;
                    });
                };
            });
        }

        new Setting(contentEl)
            .addButton(btn => btn
                .setButtonText(this.isEdit ? "💾 Save Boss" : "⚔️ Start Boss Fight!")
                .setCta()
                .onClick(async () => {
                    if (!name) {
                        new Notice("Boss needs a name!");
                        return;
                    }

                    if (!this.plugin.settings.bossFights) {
                        this.plugin.settings.bossFights = [];
                    }

                    let boss = existing;
                    if (this.isEdit) {
                        const hpRatio = existing.maxHp > 0 ? existing.currentHp / existing.maxHp : 1;
                        existing.name = name;
                        existing.description = description;
                        existing.icon = icon;
                        existing.imagePath = imagePath;
                        existing.tier = tier;
                        existing.domain = domain;
                        existing.maxHp = maxHp;
                        if (!existing.defeated) {
                            existing.currentHp = Math.max(1, Math.round(maxHp * hpRatio));
                        }
                        boss = existing;
                    } else {
                        boss = {
                            id: Date.now().toString(),
                            name,
                            description,
                            icon,
                            imagePath,
                            tier,
                            maxHp,
                            currentHp: maxHp,
                            domain,
                            defeated: false,
                            tomeId: null,
                            flowerId: null,
                            createdAt: new Date().toISOString()
                        };
                        this.plugin.settings.bossFights.push(boss);
                    }

                    // Primordial/soberano → tomo; resto → flor (mutuamente excluyentes)
                    if (bossUsesTome(tier)) {
                        this.plugin.assignTomeToBoss(boss.id, tomeId || null, description);
                        this.plugin.assignFlowerToBoss(boss.id, null);
                    } else {
                        this.plugin.assignFlowerToBoss(boss.id, flowerId || null, description);
                        this.plugin.assignTomeToBoss(boss.id, null);
                    }
                    await this.plugin.saveSettings();

                    new Notice(this.isEdit
                        ? `🐉 Boss "${name}" actualizado.`
                        : `🐉 Boss "${name}" has appeared! Defeat it by completing ${domain} tasks!`);
                    this.onSubmit();
                    this.close();
                }));
    }

    onClose() { this.contentEl.empty(); }
}

// ============================================================================
// ADD SKILL MODAL
// ============================================================================
class AddSkillModal extends Modal {
    constructor(app, plugin, onSubmit) {
        super(app);
        this.plugin = plugin;
        this.onSubmit = onSubmit;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.addClass('rpg-add-skill-modal');

        contentEl.createEl('h2', { text: '🎯 Add New Spell' });

        let name = '';
        let category = 'vocation';
        let description = '';

        new Setting(contentEl)
            .setName('Spell Name')
            .setDesc('What spell are you developing?')
            .addText(text => text
                .setPlaceholder('e.g., Meditación')
                .onChange(value => name = value));

        new Setting(contentEl)
            .setName('Category')
            .setDesc('Which quadrant does this spell belong to?')
            .addDropdown(dd => {
                Object.entries(SKILL_CATEGORIES).forEach(([id, info]) => {
                    dd.addOption(id, `${info.icon} ${info.name}`);
                });
                dd.setValue('vocation');
                dd.onChange(value => category = value);
            });

        new Setting(contentEl)
            .setName('Description')
            .setDesc('Optional description of this spell')
            .addTextArea(text => text
                .setPlaceholder('What does this spell do?')
                .onChange(value => description = value));

        // Examples section
        const examplesDiv = contentEl.createDiv({ cls: 'rpg-skill-examples-section' });
        examplesDiv.createEl('h4', { text: '💡 Example Spells by Category' });

        Object.entries(SKILL_CATEGORIES).forEach(([id, info]) => {
            const catDiv = examplesDiv.createDiv({ cls: 'rpg-skill-example-cat' });
            catDiv.innerHTML = `<strong>${info.icon} ${info.name}:</strong> ${info.examples.join(', ')}`;
        });

        new Setting(contentEl)
            .addButton(btn => btn
                .setButtonText('Cancel')
                .onClick(() => this.close()))
            .addButton(btn => btn
                .setButtonText('Add Spell')
                .setCta()
                .onClick(async () => {
                    if (!name.trim()) {
                        new Notice('Please enter a spell name');
                        return;
                    }

                    const skillService = new SkillService(this.plugin);
                    const skill = skillService.createSkill(name.trim(), category, 'manual', description.trim());

                    this.plugin.logActivity('skill_added', `Added spell: ${skill.name}`, { category });

                    await this.plugin.saveSettings();
                    new Notice(`🎯 Spell added: ${skill.name}`);
                    this.onSubmit();
                    this.close();
                }));
    }

    onClose() { this.contentEl.empty(); }
}

// ============================================================================
// NPC DIALOG MODAL
// ============================================================================
class NPCDialogModal extends Modal {
    constructor(app, plugin, npc, questSuggestion, onSubmit) {
        super(app);
        this.plugin = plugin;
        this.npc = npc;
        this.questSuggestion = questSuggestion;
        this.onSubmit = onSubmit;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.addClass('rpg-npc-dialog-modal');

        // NPC Header
        const header = contentEl.createDiv({ cls: 'rpg-npc-dialog-header' });
        header.createDiv({ cls: 'rpg-npc-dialog-icon', text: this.npc.icon });
        const headerInfo = header.createDiv({ cls: 'rpg-npc-dialog-info' });
        headerInfo.createEl('h2', { text: this.npc.name });
        headerInfo.createDiv({ cls: 'rpg-npc-dialog-role', text: this.npc.role });

        // Dialogue
        const dialogueBox = contentEl.createDiv({ cls: 'rpg-npc-dialogue-box' });
        dialogueBox.createEl('p', { text: `"${this.npc.dialogue}"` });

        // Quest Suggestion
        if (this.questSuggestion) {
            const questSection = contentEl.createDiv({ cls: 'rpg-npc-quest-section' });
            questSection.createEl('h3', { text: '📜 Quest Suggestion' });

            const questCard = questSection.createDiv({ cls: 'rpg-npc-quest-card' });
            questCard.createDiv({ cls: 'rpg-npc-quest-domain', text: `${this.questSuggestion.domain.icon} ${this.questSuggestion.domain.name}` });
            questCard.createDiv({ cls: 'rpg-npc-quest-name', text: this.questSuggestion.questName });

            const rewards = questCard.createDiv({ cls: 'rpg-npc-quest-rewards' });
            rewards.createSpan({ text: `⭐ ${this.questSuggestion.xp} XP` });
            rewards.createSpan({ text: `💰 ${this.questSuggestion.gold}g` });

            const acceptBtn = questSection.createEl('button', {
                text: '✅ Accept Quest',
                cls: 'rpg-full-width-btn primary'
            });
            acceptBtn.onclick = async () => {
                const newQuest = {
                    name: this.questSuggestion.questName,
                    xp: this.questSuggestion.xp,
                    gold: this.questSuggestion.gold,
                    domain: this.questSuggestion.domain.id,
                    difficulty: 'medium',
                    completed: false,
                    npcGiver: this.npc.id
                };
                this.plugin.settings.quests.push(newQuest);

                // Log activity
                this.plugin.logActivity('quest_complete', `Accepted quest from ${this.npc.name}`, {
                    questName: this.questSuggestion.questName
                });

                await this.plugin.saveSettings();
                new Notice(`📜 Quest accepted: ${this.questSuggestion.questName}`);
                this.onSubmit();
                this.close();
            };
        } else {
            contentEl.createDiv({ cls: 'rpg-npc-no-quest', text: 'No quest available right now. Check back later!' });
        }

        // Close button
        const closeBtn = contentEl.createEl('button', {
            text: 'Farewell',
            cls: 'rpg-full-width-btn secondary'
        });
        closeBtn.onclick = () => this.close();
    }

    onClose() { this.contentEl.empty(); }
}

// ============================================================================
// SETTINGS TAB
// ============================================================================

class LifeRPGSettingTab extends PluginSettingTab {
    constructor(app, plugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display() {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl('h2', { text: 'Life RPG Settings' });

        // AI Settings Section
        containerEl.createEl('h3', { text: '🤖 AI Configuration' });

        const ai = this.plugin.settings.ai || {};
        const currentProvider = ai.provider || 'openrouter';

        // Provider Selection
        new Setting(containerEl)
            .setName('AI Provider')
            .setDesc('Choose your AI service provider for chat and coaching.')
            .addDropdown(dd => {
                Object.entries(AI_PROVIDERS).forEach(([id, provider]) => {
                    dd.addOption(id, `${provider.name} - ${provider.description}`);
                });
                dd.setValue(currentProvider);
                dd.onChange(async (value) => {
                    if (!this.plugin.settings.ai) {
                        this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                    }
                    this.plugin.settings.ai.provider = value;
                    await this.plugin.saveSettings();
                    this.display(); // Refresh to show provider-specific options
                });
            });

        // API Key for current provider
        const providerConfig = AI_PROVIDERS[currentProvider];
        const apiKeyPlaceholders = {
            openrouter: 'sk-or-v1-...',
            openai: 'sk-...',
            anthropic: 'sk-ant-...',
            google: 'AIza...'
        };

        new Setting(containerEl)
            .setName(`${providerConfig.name} API Key`)
            .setDesc(`Enter your ${providerConfig.name} API key`)
            .addText(text => text
                .setPlaceholder(apiKeyPlaceholders[currentProvider] || 'Enter API key...')
                .setValue(ai.apiKeys?.[currentProvider] || ai.openRouterApiKey || '')
                .onChange(async (value) => {
                    if (!this.plugin.settings.ai) {
                        this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                    }
                    if (!this.plugin.settings.ai.apiKeys) {
                        this.plugin.settings.ai.apiKeys = {};
                    }
                    this.plugin.settings.ai.apiKeys[currentProvider] = value;
                    // Also update legacy field for backwards compatibility
                    if (currentProvider === 'openrouter') {
                        this.plugin.settings.ai.openRouterApiKey = value;
                    }
                    await this.plugin.saveSettings();
                }));

        // Model Selection for current provider
        const chatModels = getChatModels(currentProvider);
        if (chatModels.length > 0) {
            new Setting(containerEl)
                .setName('Chat Model')
                .setDesc(`Choose which ${providerConfig.name} model to use for the Elder and coaching.`)
                .addDropdown(dd => {
                    chatModels.forEach(model => {
                        dd.addOption(model.id, model.name);
                    });
                    dd.setValue(ai.selectedModels?.[currentProvider] || chatModels[0].id);
                    dd.onChange(async (value) => {
                        if (!this.plugin.settings.ai) {
                            this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                        }
                        if (!this.plugin.settings.ai.selectedModels) {
                            this.plugin.settings.ai.selectedModels = {};
                        }
                        this.plugin.settings.ai.selectedModels[currentProvider] = value;
                        await this.plugin.saveSettings();
                    });
                });
        }

        new Setting(containerEl)
            .setName('Temperature')
            .setDesc('Controls randomness. Lower = more focused, Higher = more creative (0.0 - 1.0)')
            .addSlider(slider => slider
                .setLimits(0, 1, 0.1)
                .setValue(ai.temperature || 0.7)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    if (!this.plugin.settings.ai) {
                        this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                    }
                    this.plugin.settings.ai.temperature = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Max Tokens')
            .setDesc('Maximum length of AI responses (100 - 4000)')
            .addText(text => text
                .setValue(String(ai.maxTokens || 1000))
                .onChange(async (value) => {
                    const num = parseInt(value);
                    if (!isNaN(num) && num >= 100 && num <= 4000) {
                        if (!this.plugin.settings.ai) {
                            this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                        }
                        this.plugin.settings.ai.maxTokens = num;
                        await this.plugin.saveSettings();
                    }
                }));

        // Provider-specific info
        const infoEl = containerEl.createDiv({ cls: 'rpg-settings-info' });
        const providerInstructions = {
            openrouter: {
                title: '📖 OpenRouter Setup',
                steps: [
                    'Go to openrouter.ai and create an account',
                    'Navigate to Keys section',
                    'Create a new API key',
                    'Copy and paste it above'
                ],
                note: 'OpenRouter provides access to 100+ AI models with one API key. Pay only for what you use.'
            },
            openai: {
                title: '📖 OpenAI Setup',
                steps: [
                    'Go to platform.openai.com',
                    'Sign in or create an account',
                    'Go to API Keys section',
                    'Create a new secret key'
                ],
                note: 'OpenAI provides GPT models directly. Requires a paid account with credits.'
            },
            anthropic: {
                title: '📖 Anthropic Setup',
                steps: [
                    'Go to console.anthropic.com',
                    'Sign in or create an account',
                    'Go to API Keys section',
                    'Create a new key'
                ],
                note: 'Anthropic provides Claude models directly. Note: Anthropic does not support embeddings.'
            },
            google: {
                title: '📖 Google AI Setup',
                steps: [
                    'Go to makersuite.google.com',
                    'Sign in with your Google account',
                    'Click "Get API key"',
                    'Create a key for a new or existing project'
                ],
                note: 'Google AI Studio provides Gemini models. Free tier available with rate limits.'
            }
        };

        const info = providerInstructions[currentProvider];
        infoEl.createEl('h4', { text: info.title });
        infoEl.createEl('ol', {}, ol => {
            info.steps.forEach(step => {
                ol.createEl('li', { text: step });
            });
        });
        infoEl.createEl('p', { text: info.note, cls: 'rpg-settings-note' });

        // Show configured providers status
        const configuredProviders = Object.entries(AI_PROVIDERS)
            .filter(([id]) => ai.apiKeys?.[id] || (id === 'openrouter' && ai.openRouterApiKey))
            .map(([id, config]) => config.name);

        if (configuredProviders.length > 0) {
            const statusEl = containerEl.createDiv({ cls: 'rpg-settings-status' });
            statusEl.innerHTML = `<strong>✅ Configured providers:</strong> ${configuredProviders.join(', ')}`;
        }

        // Journal Intelligence Section
        containerEl.createEl('h3', { text: '📓 Journal Intelligence' });

        new Setting(containerEl)
            .setName('Enable Journal Analysis')
            .setDesc('Analyze your journal entries to affect character stats')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.journalSettings?.enabled ?? true)
                .onChange(async (value) => {
                    if (!this.plugin.settings.journalSettings) {
                        this.plugin.settings.journalSettings = JSON.parse(JSON.stringify(DEFAULT_JOURNAL_SETTINGS));
                    }
                    this.plugin.settings.journalSettings.enabled = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Scan Mode')
            .setDesc('How to identify journal entries')
            .addDropdown(dropdown => dropdown
                .addOption('folder', 'By Folder')
                .addOption('tag', 'By Tag')
                .setValue(this.plugin.settings.journalSettings?.scanMode || 'folder')
                .onChange(async (value) => {
                    if (!this.plugin.settings.journalSettings) {
                        this.plugin.settings.journalSettings = JSON.parse(JSON.stringify(DEFAULT_JOURNAL_SETTINGS));
                    }
                    this.plugin.settings.journalSettings.scanMode = value;
                    await this.plugin.saveSettings();
                    this.display(); // Refresh to show relevant option
                }));

        if (this.plugin.settings.journalSettings?.scanMode === 'folder' || !this.plugin.settings.journalSettings?.scanMode) {
            new Setting(containerEl)
                .setName('Journal Folder')
                .setDesc('Folder containing your journal entries (without leading slash)')
                .addText(text => text
                    .setPlaceholder('Journal')
                    .setValue(this.plugin.settings.journalSettings?.journalFolder || 'Journal')
                    .onChange(async (value) => {
                        if (!this.plugin.settings.journalSettings) {
                            this.plugin.settings.journalSettings = JSON.parse(JSON.stringify(DEFAULT_JOURNAL_SETTINGS));
                        }
                        this.plugin.settings.journalSettings.journalFolder = value;
                        await this.plugin.saveSettings();
                    }));
        } else {
            new Setting(containerEl)
                .setName('Journal Tag')
                .setDesc('Tag to identify journal entries')
                .addText(text => text
                    .setPlaceholder('#journal')
                    .setValue(this.plugin.settings.journalSettings?.journalTag || '#journal')
                    .onChange(async (value) => {
                        if (!this.plugin.settings.journalSettings) {
                            this.plugin.settings.journalSettings = JSON.parse(JSON.stringify(DEFAULT_JOURNAL_SETTINGS));
                        }
                        this.plugin.settings.journalSettings.journalTag = value;
                        await this.plugin.saveSettings();
                    }));
        }

        // Info about Journal Intelligence
        const journalInfoEl = containerEl.createDiv({ cls: 'rpg-settings-info' });
        journalInfoEl.innerHTML = `
            <p><strong>How Journal Intelligence Works:</strong></p>
            <ul>
                <li>Scans journal entries for keywords related to life domains</li>
                <li>Analyzes sentiment (positive/negative) to adjust HP and XP</li>
                <li>Longer entries earn Gold (1g per 100 words)</li>
                <li>With AI enabled, provides deeper analysis and personalized suggestions</li>
            </ul>
        `;

        // Embedding & Semantic Search Section
        containerEl.createEl('h3', { text: '🔍 Semantic Search & Elder Memory' });

        new Setting(containerEl)
            .setName('Enable Embeddings')
            .setDesc('Create embeddings for journal entries to enable semantic search and Elder memory.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.ai?.embeddingEnabled ?? true)
                .onChange(async (value) => {
                    if (!this.plugin.settings.ai) {
                        this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                    }
                    this.plugin.settings.ai.embeddingEnabled = value;
                    await this.plugin.saveSettings();
                }));

        // Embedding Provider Selection (only providers that support embeddings)
        const embeddingProviders = Object.entries(AI_PROVIDERS)
            .filter(([id, config]) => config.supportsEmbeddings);

        const currentEmbeddingProvider = this.plugin.settings.ai?.embeddingProvider ||
                                         this.plugin.settings.ai?.provider || 'openrouter';

        new Setting(containerEl)
            .setName('Embedding Provider')
            .setDesc('Choose which provider to use for embeddings (can be different from chat).')
            .addDropdown(dd => {
                embeddingProviders.forEach(([id, config]) => {
                    dd.addOption(id, config.name);
                });
                dd.setValue(currentEmbeddingProvider);
                dd.onChange(async (value) => {
                    if (!this.plugin.settings.ai) {
                        this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                    }
                    this.plugin.settings.ai.embeddingProvider = value;
                    await this.plugin.saveSettings();
                    this.display(); // Refresh to show provider-specific models
                });
            });

        // Embedding Model Selection for current embedding provider
        const embeddingModels = getEmbeddingModels(currentEmbeddingProvider);
        if (embeddingModels.length > 0) {
            new Setting(containerEl)
                .setName('Embedding Model')
                .setDesc(`Choose which ${AI_PROVIDERS[currentEmbeddingProvider].name} model to use for embeddings.`)
                .addDropdown(dd => {
                    embeddingModels.forEach(model => {
                        dd.addOption(model.id, `${model.name} (${model.dimensions}d)`);
                    });
                    const currentModel = this.plugin.settings.ai?.selectedEmbeddingModels?.[currentEmbeddingProvider] ||
                                        embeddingModels[0].id;
                    dd.setValue(currentModel);
                    dd.onChange(async (value) => {
                        if (!this.plugin.settings.ai) {
                            this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                        }
                        if (!this.plugin.settings.ai.selectedEmbeddingModels) {
                            this.plugin.settings.ai.selectedEmbeddingModels = {};
                        }
                        this.plugin.settings.ai.selectedEmbeddingModels[currentEmbeddingProvider] = value;
                        await this.plugin.saveSettings();
                    });
                });
        } else {
            const noEmbedMsg = containerEl.createDiv({ cls: 'rpg-settings-warning' });
            noEmbedMsg.textContent = `⚠️ ${AI_PROVIDERS[currentEmbeddingProvider]?.name || 'This provider'} does not support embeddings. Please choose a different embedding provider.`;
        }

        // Check if embedding provider has API key configured
        const embeddingApiKey = this.plugin.settings.ai?.apiKeys?.[currentEmbeddingProvider] ||
                               (currentEmbeddingProvider === 'openrouter' ? this.plugin.settings.ai?.openRouterApiKey : '');
        if (!embeddingApiKey && embeddingModels.length > 0) {
            const warningEl = containerEl.createDiv({ cls: 'rpg-settings-warning' });
            warningEl.textContent = `⚠️ No API key configured for ${AI_PROVIDERS[currentEmbeddingProvider].name}. Please add your API key above.`;
        }

        new Setting(containerEl)
            .setName('Elder Memory')
            .setDesc('Allow the Elder to recall relevant past journal entries when chatting.')
            .addToggle(toggle => toggle
                .setValue(this.plugin.settings.ai?.elderMemoryEnabled ?? true)
                .onChange(async (value) => {
                    if (!this.plugin.settings.ai) {
                        this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                    }
                    this.plugin.settings.ai.elderMemoryEnabled = value;
                    await this.plugin.saveSettings();
                }));

        new Setting(containerEl)
            .setName('Memory Count')
            .setDesc('Number of relevant past entries to include in Elder conversations (1-5)')
            .addSlider(slider => slider
                .setLimits(1, 5, 1)
                .setValue(this.plugin.settings.ai?.elderMemoryCount || 3)
                .setDynamicTooltip()
                .onChange(async (value) => {
                    if (!this.plugin.settings.ai) {
                        this.plugin.settings.ai = JSON.parse(JSON.stringify(DEFAULT_AI_SETTINGS));
                    }
                    this.plugin.settings.ai.elderMemoryCount = value;
                    await this.plugin.saveSettings();
                }));

        // Embedding stats
        const embeddingsCount = this.plugin.settings.journalSettings?.embeddings?.length || 0;
        const embeddingInfoEl = containerEl.createDiv({ cls: 'rpg-settings-info' });
        embeddingInfoEl.innerHTML = `
            <p><strong>Embedding Statistics:</strong></p>
            <ul>
                <li>Journal entries indexed: ${embeddingsCount}</li>
                <li>Embedding provider: ${AI_PROVIDERS[currentEmbeddingProvider]?.name || currentEmbeddingProvider}</li>
                <li>Semantic search: ${embeddingsCount > 0 ? '✅ Available' : '❌ Sync journals first'}</li>
                <li>Elder memory: ${this.plugin.settings.ai?.elderMemoryEnabled && embeddingsCount > 0 ? '✅ Active' : '❌ Needs embeddings'}</li>
            </ul>
        `;

        // Clear embeddings button
        if (embeddingsCount > 0) {
            new Setting(containerEl)
                .setName('Clear Embeddings')
                .setDesc('Remove all stored embeddings. You will need to sync journals again to recreate them.')
                .addButton(btn => btn
                    .setButtonText('Clear All Embeddings')
                    .setWarning()
                    .onClick(async () => {
                        if (!this.plugin.settings.journalSettings) {
                            this.plugin.settings.journalSettings = JSON.parse(JSON.stringify(DEFAULT_JOURNAL_SETTINGS));
                        }
                        this.plugin.settings.journalSettings.embeddings = [];
                        await this.plugin.saveSettings();
                        new Notice('🗑️ All embeddings cleared');
                        this.display();
                    }));
        }

        // Game Actions Section
        containerEl.createEl('h3', { text: '🎮 Game Actions' });

        new Setting(containerEl)
            .setName('Heal HP')
            .setDesc('Manually restore health points')
            .addButton(btn => btn
                .setButtonText('Heal 10 HP')
                .onClick(async () => {
                    this.plugin.heal(10);
                    new Notice('💚 Healed 10 HP!');
                }))
            .addButton(btn => btn
                .setButtonText('Full Heal')
                .onClick(async () => {
                    this.plugin.settings.hp = this.plugin.settings.maxHp;
                    await this.plugin.saveSettings();
                    new Notice('💚 Fully healed!');
                }));

        new Setting(containerEl)
            .setName('Take Damage')
            .setDesc('Manually reduce health points (for testing)')
            .addButton(btn => btn
                .setButtonText('Take 10 Damage')
                .onClick(async () => {
                    this.plugin.takeDamage(10);
                    new Notice('💔 Took 10 damage!');
                }));

        new Setting(containerEl)
            .setName('Add Gold')
            .setDesc('Manually add gold (for testing)')
            .addButton(btn => btn
                .setButtonText('+50 Gold')
                .onClick(async () => {
                    this.plugin.settings.gold += 50;
                    await this.plugin.saveSettings();
                    new Notice('🪙 Added 50 gold!');
                }));

        // Danger Zone
        containerEl.createEl('h3', { text: '⚠️ Danger Zone' });

        new Setting(containerEl)
            .setName('Clear Chat History')
            .setDesc('Delete all AI conversation history')
            .addButton(btn => btn
                .setButtonText('Clear Chat')
                .setWarning()
                .onClick(async () => {
                    if (confirm('Clear all AI chat history?')) {
                        if (this.plugin.settings.ai) {
                            this.plugin.settings.ai.chatHistory = [];
                        }
                        await this.plugin.saveSettings();
                        new Notice('🗑️ Chat history cleared!');
                    }
                }));

        new Setting(containerEl)
            .setName('Reset All Data')
            .setDesc('⚠️ This will delete ALL progress including character, habits, quests, and achievements!')
            .addButton(btn => btn
                .setButtonText('Reset Everything')
                .setWarning()
                .onClick(async () => {
                    if (confirm('⚠️ Are you SURE? This will reset ALL your progress and cannot be undone!')) {
                        await this.plugin.resetAllData();
                        new Notice('🔄 All data has been reset!');
                        this.display(); // Refresh settings view
                    }
                }));
    }
}

// ============================================================================
// MAIN PLUGIN CLASS
// ============================================================================

module.exports = class LifeRPG extends Plugin {
    async onload() {
        console.log('Loading Life RPG Plugin v3.0 - AI Coach Edition');
        await this.loadSettings();
        const initializedNativeHabits = this.initializeNativeHabitSpells();
        const tomesCatalogChanged = this.ensureTomesCatalog();
        const flowersCatalogChanged = this.ensureFlowersCatalog();
        this.skillTreeService = new SkillTreeService(this);
        this.questEventService = new QuestEventService(this);
        this.questCampaignService = new QuestCampaignService(this);
        const skillTreeCleaned = this.skillTreeService.cleanLegacySeed();
        const campaignsMigrated = this.questCampaignService.ensureEveVacumCampaign();
        this.checkDailyReset();
        this.habitSkillSyncService = new HabitSkillSyncService(this);

        this.registerView(VIEW_TYPE_HERO, (leaf) => new HeroView(leaf, this));
        this.addRibbonIcon('swords', 'Open Hero Sheet', () => this.activateView());
        this.addCommand({ id: 'open-hero-sheet', name: 'Open Hero Sheet', callback: () => this.activateView() });
        this.addCommand({ id: 'hito-story-editor', name: 'Cuéntame la historia de hoy (After Review + hitos)', callback: () => {
            new HitoStoryEditorModal(this.app, this).open();
        }});
        this.addCommand({ id: 'link-hito-to-vow', name: 'Vincular hito del diario a un vow', callback: () => {
            new LinkHitoToVowModal(this.app, this).open();
        }});
        this.addCommand({ id: 'sync-habit-skills', name: 'Sync Habit Checklists to Skills', callback: () => this.syncHabitSkills(true) });
        this.addCommand({ id: 'create-character', name: 'Create/Retake Character Assessment', callback: () => {
            new CharacterCreationModal(this.app, this, () => this.refreshViews()).open();
        }});
        this.addCommand({ id: 'ai-generate-quests', name: 'AI: Generate Quests', callback: () => {
            if (!this.settings.ai?.openRouterApiKey) {
                new Notice('⚠️ Configure OpenRouter API key in Settings → Life RPG');
                return;
            }
            new AIQuestGeneratorModal(this.app, this, () => this.refreshViews()).open();
        }});
        this.addCommand({ id: 'import-sommelier-bank', name: 'Importar banco Sommelier', callback: async () => {
            const result = this.skillTreeService.importSommelierBank();
            if (!result.ok) {
                new Notice(`❌ ${result.error}`);
                return;
            }
            if (result.alreadyImported) {
                new Notice(`Banco Sommelier ya importado (${result.total} quests).`);
                return;
            }
            await this.saveSettings();
            this.refreshViews();
            new Notice(`✅ ${result.created} quests Sommelier importadas y vinculadas a Phobos Aliénos.`);
        }});
        this.addCommand({ id: 'import-benevolencia-bank', name: 'Importar banco Benevolencia', callback: async () => {
            const result = this.skillTreeService.importBenevolenciaBank();
            if (!result.ok) {
                new Notice(`❌ ${result.error}`);
                return;
            }
            if (result.alreadyImported) {
                new Notice(`Banco Benevolencia ya importado (${result.total} quests).`);
                return;
            }
            await this.saveSettings();
            this.refreshViews();
            new Notice(`✅ ${result.created} quests Benevolencia importadas y vinculadas a Kryos.`);
        }});
        this.addCommand({ id: 'import-empatia-bank', name: 'Importar banco Empatía', callback: async () => {
            const result = this.skillTreeService.importEmpatiaBank();
            if (!result.ok) {
                new Notice(`❌ ${result.error}`);
                return;
            }
            if (result.alreadyImported) {
                new Notice(`Banco Empatía ya importado (${result.total} quests).`);
                return;
            }
            await this.saveSettings();
            this.refreshViews();
            new Notice(`✅ ${result.created} quests Empatía importadas y vinculadas a Kryos + Phobos.`);
        }});

        // Add settings tab
        this.addSettingTab(new LifeRPGSettingTab(this.app, this));

        this.statusBarItem = this.addStatusBarItem();
        this.updateStatusBar();
        if (initializedNativeHabits || skillTreeCleaned || tomesCatalogChanged || flowersCatalogChanged || campaignsMigrated) {
            await this.saveSettings();
        }

        this.registerEvent(this.app.workspace.on('editor-change', (editor, info) => this.handleQuestCompletion(editor)));

        // Campañas sugeridas (Maestro de Estudios): avisar a la vista si cambian archivos de SUGGESTIONS_FOLDER.
        // Se registra tras onLayoutReady para no recibir los 'create' de la indexación inicial del vault.
        this.app.workspace.onLayoutReady(() => {
            const inFolder = (p) => typeof p === 'string'
                && (p === SUGGESTIONS_FOLDER || p.startsWith(SUGGESTIONS_FOLDER + '/'));
            const onSuggestionFile = (file, oldPath) => {
                if (!inFolder(file && file.path) && !inFolder(oldPath)) return;
                if (this._suggestionRefreshTimer) window.clearTimeout(this._suggestionRefreshTimer);
                this._suggestionRefreshTimer = window.setTimeout(() => {
                    this._suggestionRefreshTimer = null;
                    this.app.workspace.getLeavesOfType(VIEW_TYPE_HERO).forEach((leaf) => {
                        if (leaf.view instanceof HeroView && typeof leaf.view.onSuggestionsChanged === 'function') {
                            leaf.view.onSuggestionsChanged();
                        }
                    });
                }, 400);
            };
            this.registerEvent(this.app.vault.on('create', (f) => onSuggestionFile(f)));
            this.registerEvent(this.app.vault.on('modify', (f) => onSuggestionFile(f)));
            this.registerEvent(this.app.vault.on('delete', (f) => onSuggestionFile(f)));
            this.registerEvent(this.app.vault.on('rename', (f, oldPath) => onSuggestionFile(f, oldPath)));
        });
    }

    async onunload() {
        if (this._suggestionRefreshTimer) window.clearTimeout(this._suggestionRefreshTimer);
        this.app.workspace.detachLeavesOfType(VIEW_TYPE_HERO);
    }

    async loadSettings() {
        const saved = await this.loadData() || {};

        const skillsSettings = {
            ...JSON.parse(JSON.stringify(DEFAULT_SKILLS_SETTINGS)),
            ...(saved.skillsSettings || {}),
            skills: saved.skillsSettings?.skills || []
        };

        const habitSkillSync = {
            ...JSON.parse(JSON.stringify(DEFAULT_HABIT_SKILL_SYNC)),
            ...(saved.habitSkillSync || {}),
            processedTasks: saved.habitSkillSync?.processedTasks || {},
            mappings: {
                ...DEFAULT_HABIT_SKILL_SYNC.mappings,
                ...(saved.habitSkillSync?.mappings || {})
            },
            skillCategories: {
                ...DEFAULT_HABIT_SKILL_SYNC.skillCategories,
                ...(saved.habitSkillSync?.skillCategories || {})
            }
        };

        const skillTree = {
            ...JSON.parse(JSON.stringify(DEFAULT_SKILL_TREE)),
            ...(saved.skillTree || {}),
            schools: saved.skillTree?.schools || DEFAULT_SKILL_TREE.schools,
            nodes: saved.skillTree?.nodes || [],
            seedCleaned: saved.skillTree?.seedCleaned || false
        };

        // Migrate from old skills to domains
        let domains;
        if (saved.domains) {
            domains = saved.domains;
        } else if (saved.skills) {
            const skillToDomain = {
                'health': 'health',
                'work': 'livingStandards',
                'creativity': 'culturalResilience',
                'social': 'communityVitality',
                'learning': 'education'
            };
            domains = DEFAULT_DOMAINS.map(d => {
                const oldSkill = saved.skills.find(s => skillToDomain[s.id] === d.id);
                return oldSkill ? { ...d, level: oldSkill.level, xp: oldSkill.xp } : d;
            });
        } else {
            domains = JSON.parse(JSON.stringify(DEFAULT_DOMAINS));
        }

        // Migrate habits
        const migratedHabits = (saved.habits || []).map((h, i) => {
            const skillToDomain = {
                'health': 'health',
                'work': 'livingStandards',
                'creativity': 'culturalResilience',
                'social': 'communityVitality',
                'learning': 'education'
            };
            return {
                ...h,
                id: h.id || `habit_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 6)}`,
                domain: h.domain || skillToDomain[h.skill] || 'health',
                difficulty: h.difficulty || 'medium',
                linkedSkillIds: h.linkedSkillIds || [],
                linkedBossIds: Array.isArray(h.linkedBossIds) ? h.linkedBossIds : [],
                bossDamage: h.bossDamage != null ? Number(h.bossDamage) : 10,
                skillXp: h.skillXp || 10,
                streak: h.streak || 0,
                bestStreak: h.bestStreak || 0,
                lastCompletedDate: h.lastCompletedDate || null
            };
        });

        // Migrate quests
        const migratedQuests = (saved.quests || []).map(q => {
            const skillToDomain = {
                'health': 'health',
                'work': 'livingStandards',
                'creativity': 'culturalResilience',
                'social': 'communityVitality',
                'learning': 'education'
            };
            return {
                ...q,
                domain: q.domain || skillToDomain[q.skill] || 'education',
                id: q.id || `quest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                linkedBossIds: Array.isArray(q.linkedBossIds) ? q.linkedBossIds : [],
                bossDamage: q.bossDamage || 10
            };
        });

        // Merge achievements
        const mergedAchievements = DEFAULT_ACHIEVEMENTS.map(defaultAch => {
            const savedAch = (saved.achievements || []).find(a => a.id === defaultAch.id);
            return savedAch ? { ...defaultAch, unlocked: savedAch.unlocked } : defaultAch;
        });

        const migratedBossFights = (saved.bossFights || []).map(boss => ({
            ...boss,
            tier: boss.tier || 'standard',
            imagePath: boss.imagePath || '',
            icon: boss.icon || '🐉',
            tomeId: boss.tomeId || null,
            flowerId: boss.flowerId || null
        }));

        const migratedTomes = Array.isArray(saved.tomes)
            ? saved.tomes.map(tome => ({
                id: tome.id,
                name: tome.name || tome.id,
                flatPath: tome.flatPath || '',
                description: tome.description || '',
                bossId: tome.bossId || null,
                unlocked: !!tome.unlocked,
                unlockedAt: tome.unlockedAt || null,
                damageReport: tome.damageReport || null
            }))
            : [];

        const migratedFlowers = Array.isArray(saved.flowers)
            ? saved.flowers.map(flower => ({
                id: flower.id,
                name: flower.name || flower.id,
                flatPath: flower.flatPath || '',
                description: flower.description || '',
                bossId: flower.bossId || null,
                roadmapEventId: flower.roadmapEventId || null,
                unlocked: !!flower.unlocked,
                unlockedAt: flower.unlockedAt || null,
                damageReport: flower.damageReport || null
            }))
            : [];

        let migratedVows;
        if (!Array.isArray(saved.vows)) {
            migratedVows = JSON.parse(JSON.stringify(DEFAULT_SEED_VOWS));
        } else {
            const vowService = new VowService(this);
            migratedVows = saved.vows.map(raw => vowService.normalizeVow(raw));
            const hasAutocompasion = migratedVows.some(v => String(v.id) === 'autocompasion');
            if (!hasAutocompasion) {
                migratedVows.unshift(JSON.parse(JSON.stringify(DEFAULT_SEED_VOWS[0])));
            }
        }

        const characterProfile = saved.characterProfile
            ? {
                ...saved.characterProfile,
                imagePath: saved.characterProfile.imagePath || ''
            }
            : null;

        this.settings = {
            level: saved.level || 1,
            xp: saved.xp || 0,
            hp: saved.hp || 100,
            maxHp: saved.maxHp || 100,
            gold: saved.gold || 0,
            totalGoldEarned: saved.totalGoldEarned || 0,
            totalHabitsCompleted: saved.totalHabitsCompleted || 0,
            totalQuestsCompleted: saved.totalQuestsCompleted || 0,
            lastPlayedDate: saved.lastPlayedDate || new Date().toDateString(),
            domains: domains,
            habits: migratedHabits,
            badHabits: saved.badHabits || [],
            quests: migratedQuests,
            rewards: saved.rewards || [],
            achievements: mergedAchievements,
            characterProfile: characterProfile,
            ai: saved.ai || { ...DEFAULT_AI_SETTINGS },
            aiQuestsGenerated: saved.aiQuestsGenerated || 0,
            // HUMAN 3.0 Framework
            currentPhase: saved.currentPhase || 'dissonance',
            psychicEntropy: saved.psychicEntropy || 0,
            lastWisdomDate: saved.lastWisdomDate || null,
            dailyWisdom: saved.dailyWisdom || null,
            // Activity Log & NPC System
            activityLog: saved.activityLog || [],
            activityLogArchives: saved.activityLogArchives || {},
            dismissedNativeHabits: Array.isArray(saved.dismissedNativeHabits) ? saved.dismissedNativeHabits : [],
            npcs: saved.npcs || JSON.parse(JSON.stringify(DEFAULT_NPCS)),
            lastPenaltyCheck: saved.lastPenaltyCheck || null,
            penaltyEnabled: saved.penaltyEnabled !== undefined ? saved.penaltyEnabled : true,
            // Boss Fight System
            bossFights: migratedBossFights,
            totalBossesDefeated: saved.totalBossesDefeated || 0,
            // Knowledge Tomes & Flowers
            tomes: migratedTomes,
            flowers: migratedFlowers,
            vows: migratedVows,
            // Dungeon System (Focus Sessions)
            activeDungeon: saved.activeDungeon || null,
            totalDungeonsCleared: saved.totalDungeonsCleared || 0,
            totalFocusMinutes: saved.totalFocusMinutes || 0,
            // Energy Station
            energy: saved.energy || 100,
            maxEnergy: saved.maxEnergy || 100,
            moodLog: saved.moodLog || [],
            lastMoodCheck: saved.lastMoodCheck || null,
            sleepLog: saved.sleepLog || [],
            tpnExperiment: saved.tpnExperiment || {
                config: { start: '2026-08-22', wake: '07:00', bed: '22:00' },
                entries: []
            },
            // Difficulty
            gameDifficulty: saved.gameDifficulty || 'normal',
            // Daily Summary
            dailyStats: saved.dailyStats || {},
            // Journal Intelligence
            journalSettings: saved.journalSettings || JSON.parse(JSON.stringify(DEFAULT_JOURNAL_SETTINGS)),
            // Skills
            skillsSettings: skillsSettings,
            habitSkillSync: habitSkillSync,
            // Skill Tree
            skillTree: skillTree,
            // Quest roadmaps / events
            questEvents: Array.isArray(saved.questEvents) ? saved.questEvents : [],
            questCampaigns: Array.isArray(saved.questCampaigns) ? saved.questCampaigns : [],
            // Campana AM (WinClock + Toggl por bloques)
            habitTimerChainEnabled: saved.habitTimerChainEnabled !== undefined
                ? saved.habitTimerChainEnabled
                : true,
            togglApiToken: saved.togglApiToken || '',
            togglWorkspaceId: saved.togglWorkspaceId || DEFAULT_TOGGL_WORKSPACE_ID,
            // Legacy field kept empty — block chain lives in DEFAULT_HABIT_CYCLE_CHAIN
            habitTimerChain: {}
        };

        if (!Array.isArray(saved.vows) || !saved.vows.some(v => String(v.id) === 'autocompasion')) {
            await this.saveSettings();
        }
    }

    async saveSettings() {
        await this.saveData(this.settings);
        this.updateStatusBar();
    }

    async resetAllData() {
        this.settings = {
            level: 1, xp: 0, hp: 100, maxHp: 100, gold: 0,
            totalGoldEarned: 0, totalHabitsCompleted: 0, totalQuestsCompleted: 0,
            lastPlayedDate: new Date().toDateString(),
            domains: JSON.parse(JSON.stringify(DEFAULT_DOMAINS)),
            habits: [], badHabits: [], quests: [], rewards: [],
            achievements: JSON.parse(JSON.stringify(DEFAULT_ACHIEVEMENTS)),
            characterProfile: null,
            ai: { ...DEFAULT_AI_SETTINGS },
            aiQuestsGenerated: 0,
            // HUMAN 3.0 Framework
            currentPhase: 'dissonance',
            psychicEntropy: 0,
            lastWisdomDate: null,
            dailyWisdom: null,
            // Activity Log & NPC System
            activityLog: [],
            activityLogArchives: {},
            dismissedNativeHabits: [],
            npcs: JSON.parse(JSON.stringify(DEFAULT_NPCS)),
            lastPenaltyCheck: null,
            penaltyEnabled: true,
            // Boss Fight System
            bossFights: [],
            totalBossesDefeated: 0,
            // Knowledge Tomes & Flowers
            tomes: [],
            flowers: [],
            vows: JSON.parse(JSON.stringify(DEFAULT_SEED_VOWS)),
            // Dungeon System
            activeDungeon: null,
            totalDungeonsCleared: 0,
            totalFocusMinutes: 0,
            // Energy Station
            energy: 100,
            maxEnergy: 100,
            moodLog: [],
            lastMoodCheck: null,
            sleepLog: [],
            tpnExperiment: {
                config: { start: '2026-08-22', wake: '07:00', bed: '22:00' },
                entries: []
            },
            // Difficulty & Daily
            gameDifficulty: 'normal',
            dailyStats: {},
            // Journal Intelligence
            journalSettings: JSON.parse(JSON.stringify(DEFAULT_JOURNAL_SETTINGS)),
            // Skills
            skillsSettings: JSON.parse(JSON.stringify(DEFAULT_SKILLS_SETTINGS)),
            habitSkillSync: JSON.parse(JSON.stringify(DEFAULT_HABIT_SKILL_SYNC)),
            // Skill Tree
            skillTree: JSON.parse(JSON.stringify(DEFAULT_SKILL_TREE)),
            questEvents: [],
            questCampaigns: [],
            // Campana AM (WinClock + Toggl por bloques)
            habitTimerChainEnabled: true,
            togglApiToken: '',
            togglWorkspaceId: DEFAULT_TOGGL_WORKSPACE_ID,
            habitTimerChain: {}
        };
        await this.saveSettings();
        new Notice("🔄 All data has been reset!");
    }

    checkDailyReset() {
        const today = new Date().toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();

        if (this.settings.lastPlayedDate !== today) {
            console.log("Life RPG: New Day Detected!");

            this.settings.habits.forEach(h => {
                if (h.completed && h.lastCompletedDate === yesterday) {
                    h.streak = (h.streak || 0) + 1;
                    h.bestStreak = Math.max(h.bestStreak || 0, h.streak);
                } else if (!h.completed) {
                    h.streak = 0;
                }
                h.completed = false;
            });

            // Increase entropy for incomplete tasks (HUMAN 3.0)
            const incompleteTasks = this.settings.quests.filter(q => !q.completed).length;
            if (incompleteTasks > 0) {
                this.settings.psychicEntropy = Math.min(100, (this.settings.psychicEntropy || 0) + incompleteTasks * 2);
            }

            this.settings.lastPlayedDate = today;
            this.maybeArchivePreviousMonths();
            if (!this.questEventService) {
                this.questEventService = new QuestEventService(this);
            }
            this.questEventService.ensureTodayBoard();
            this.saveSettings();
            this.checkAchievements();
            this.checkWeeklyPenalty(); // Check for debt penalty
            new Notice("☀️ New day! Habits reset. Keep your streaks going!");
        } else {
            // Still roll up completed months if plugin stayed open across month boundary
            if (this.maybeArchivePreviousMonths()) {
                this.saveSettings();
            }
            if (!this.questEventService) {
                this.questEventService = new QuestEventService(this);
            }
            if (this.questEventService.ensureTodayBoard()) {
                this.saveSettings();
            }
        }
    }

    getMonthKey(dateInput = new Date()) {
        const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
        if (Number.isNaN(d.getTime())) return null;
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }

    summarizeActivityEvents(events) {
        const habitMap = {};
        const questMap = {};

        const bump = (map, name, details = {}) => {
            if (!map[name]) {
                map[name] = { name, completions: 0, bossDamageByBossId: {} };
            }
            map[name].completions += 1;
            const bossIds = Array.isArray(details.linkedBossIds) ? details.linkedBossIds : [];
            const damage = Number(details.bossDamage) || 0;
            if (damage > 0) {
                bossIds.forEach(bossId => {
                    map[name].bossDamageByBossId[bossId] = (map[name].bossDamageByBossId[bossId] || 0) + damage;
                });
            }
        };

        events.forEach(ev => {
            if (ev.category === 'habit_complete') bump(habitMap, ev.description, ev.details || {});
            else if (ev.category === 'quest_complete') bump(questMap, ev.description, ev.details || {});
        });

        return {
            habitSummaries: Object.values(habitMap),
            questSummaries: Object.values(questMap)
        };
    }

    mergeArchiveSummaries(existing = [], incoming = []) {
        const map = {};
        [...existing, ...incoming].forEach(item => {
            if (!item?.name) return;
            if (!map[item.name]) {
                map[item.name] = {
                    name: item.name,
                    completions: 0,
                    bossDamageByBossId: {}
                };
            }
            map[item.name].completions += Number(item.completions) || 0;
            Object.entries(item.bossDamageByBossId || {}).forEach(([bossId, dmg]) => {
                map[item.name].bossDamageByBossId[bossId] =
                    (map[item.name].bossDamageByBossId[bossId] || 0) + (Number(dmg) || 0);
            });
        });
        return Object.values(map);
    }

    archiveMonth(monthKey, { showNotice = false } = {}) {
        const s = this.settings;
        if (!monthKey) {
            if (showNotice) new Notice('Mes inválido para archivar.');
            return false;
        }

        if (!s.activityLogArchives) s.activityLogArchives = {};

        const remaining = [];
        const toArchive = [];
        (s.activityLog || []).forEach(ev => {
            const key = this.getMonthKey(ev.timestamp);
            if (key === monthKey) toArchive.push(ev);
            else remaining.push(ev);
        });

        if (toArchive.length === 0) {
            if (showNotice) new Notice(`No hay eventos del mes ${monthKey} en el log vivo.`);
            return false;
        }

        const summary = this.summarizeActivityEvents(toArchive);
        const prev = s.activityLogArchives[monthKey];
        s.activityLogArchives[monthKey] = {
            month: monthKey,
            archivedAt: new Date().toISOString(),
            habitSummaries: this.mergeArchiveSummaries(prev?.habitSummaries, summary.habitSummaries),
            questSummaries: this.mergeArchiveSummaries(prev?.questSummaries, summary.questSummaries),
            rawEventsArchived: (prev?.rawEventsArchived || 0) + toArchive.length
        };
        s.activityLog = remaining;

        if (showNotice) {
            new Notice(`📦 Mes ${monthKey} archivado (${toArchive.length} eventos).`);
        }
        return true;
    }

    maybeArchivePreviousMonths() {
        const currentMonth = this.getMonthKey(new Date());
        const months = new Set();
        (this.settings.activityLog || []).forEach(ev => {
            const key = this.getMonthKey(ev.timestamp);
            if (key && key < currentMonth) months.add(key);
        });

        let changed = false;
        [...months].sort().forEach(monthKey => {
            if (this.archiveMonth(monthKey)) changed = true;
        });
        return changed;
    }

    async handleQuestCompletion(editor) {
        const lineCount = editor.lineCount();
        let changesMade = false;

        for (let i = 0; i < lineCount; i++) {
            const line = editor.getLine(i);
            const questRegex = /^\s*-\s*\[x\]\s*(.*?)#quest(?!\S)/;
            const match = line.match(questRegex);

            if (match) {
                this.gainXp(20, 10, 'education');
                const newLine = line.replace("#quest", "#quest-done");
                editor.setLine(i, newLine);
                changesMade = true;
            }
        }

        if (changesMade) this.refreshViews();
    }

    queueHabitSkillSync(file) {
        clearTimeout(this.habitSkillSyncTimer);
        this.habitSkillSyncTimer = setTimeout(() => {
            this.syncHabitSkills(false, file);
        }, 750);
    }

    async syncHabitSkills(showNotice = false, file = null) {
        if (!this.habitSkillSyncService) {
            this.habitSkillSyncService = new HabitSkillSyncService(this);
        }

        try {
            return file
                ? await this.habitSkillSyncService.syncFile(file, showNotice)
                : await this.habitSkillSyncService.syncAll(showNotice);
        } catch (error) {
            console.error('Habit skill sync failed:', error);
            if (showNotice) {
                new Notice(`Habit skill sync failed: ${error.message}`);
            }
            return { awarded: [], skipped: 0, error };
        }
    }

    initializeNativeHabitSpells() {
        const s = this.settings;
        let changed = false;

        if (!s.skillsSettings) {
            s.skillsSettings = JSON.parse(JSON.stringify(DEFAULT_SKILLS_SETTINGS));
            changed = true;
        }
        if (!Array.isArray(s.skillsSettings.skills)) {
            s.skillsSettings.skills = [];
            changed = true;
        }
        if (!Array.isArray(s.habits)) {
            s.habits = [];
            changed = true;
        }
        if (!Array.isArray(s.dismissedNativeHabits)) {
            s.dismissedNativeHabits = [];
            changed = true;
        }

        const skillService = new SkillService(this);

        s.skillsSettings.skills.forEach(skill => {
            if (this.applySpellMetadata(skill)) {
                changed = true;
            }
        });

        DEFAULT_NATIVE_HABITS.forEach(template => {
            const normalizedName = this.normalizeName(template.name);
            if (s.dismissedNativeHabits.includes(normalizedName)) {
                return;
            }

            const linkedSkillIds = template.skillNames
                .map(skillName => this.getOrCreateSpellSkill(skillService, skillName))
                .filter(Boolean)
                .map(skill => skill.id);

            const existingHabit = s.habits.find(h => this.normalizeName(h.name) === normalizedName);
            if (existingHabit) {
                if (!existingHabit.id) {
                    existingHabit.id = `habit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                    changed = true;
                }
                if (!Array.isArray(existingHabit.linkedSkillIds) || existingHabit.linkedSkillIds.length === 0) {
                    existingHabit.linkedSkillIds = linkedSkillIds;
                    changed = true;
                }
                if (!Array.isArray(existingHabit.linkedBossIds)) {
                    existingHabit.linkedBossIds = [];
                    changed = true;
                }
                if (existingHabit.bossDamage == null) {
                    existingHabit.bossDamage = 10;
                    changed = true;
                }
                if (!existingHabit.skillXp) {
                    existingHabit.skillXp = template.skillXp || 10;
                    changed = true;
                }
                if (!existingHabit.domain) {
                    existingHabit.domain = template.domain;
                    changed = true;
                }
                if (!existingHabit.difficulty) {
                    existingHabit.difficulty = template.difficulty || 'medium';
                    changed = true;
                }
                return;
            }

            s.habits.push({
                id: `habit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                name: template.name,
                xp: template.xp || 10,
                gold: template.gold || 5,
                domain: template.domain || 'health',
                difficulty: template.difficulty || 'medium',
                linkedSkillIds,
                linkedBossIds: [],
                bossDamage: 10,
                skillXp: template.skillXp || 10,
                completed: false,
                streak: 0,
                bestStreak: 0,
                lastCompletedDate: null
            });
            changed = true;
        });

        s.skillsSettings.totalSkillsDiscovered = s.skillsSettings.skills.length;
        return changed;
    }

    dismissNativeHabitName(name) {
        const normalized = this.normalizeName(name);
        if (!normalized) return;
        if (!Array.isArray(this.settings.dismissedNativeHabits)) {
            this.settings.dismissedNativeHabits = [];
        }
        const isNative = DEFAULT_NATIVE_HABITS.some(
            t => this.normalizeName(t.name) === normalized
        );
        if (isNative && !this.settings.dismissedNativeHabits.includes(normalized)) {
            this.settings.dismissedNativeHabits.push(normalized);
        }
    }

    getOrCreateSpellSkill(skillService, skillName) {
        const existingSkill = skillService.getSkills().find(skill =>
            this.normalizeName(skill.name) === this.normalizeName(skillName)
        );

        if (existingSkill) {
            this.applySpellMetadata(existingSkill);
            return existingSkill;
        }

        const spellDefaults = DEFAULT_SPELL_LIBRARY[skillName] || {};
        const skill = skillService.createSkill(
            skillName,
            spellDefaults.category || 'mind',
            'native-habit',
            spellDefaults.description || ''
        );
        this.applySpellMetadata(skill);
        return skill;
    }

    applySpellMetadata(skill) {
        if (!skill) return false;
        const defaults = DEFAULT_SPELL_LIBRARY[skill.name] || {};
        let changed = false;

        const mergedDefaults = {
            ...JSON.parse(JSON.stringify(DEFAULT_SKILL)),
            ...JSON.parse(JSON.stringify(defaults))
        };

        ['kind', 'spellSchool', 'effects', 'statesApplied', 'synergyTags', 'spellPowerBonus'].forEach(key => {
            const value = mergedDefaults[key];
            const isMissingArray = Array.isArray(value) && (!Array.isArray(skill[key]) || skill[key].length === 0);
            const isMissingValue = !Array.isArray(value) && (skill[key] === undefined || skill[key] === null || skill[key] === '');
            if (isMissingArray || isMissingValue) {
                skill[key] = Array.isArray(value) ? [...value] : value;
                changed = true;
            }
        });

        if ((!skill.description || skill.description.trim() === '') && defaults.description) {
            skill.description = defaults.description;
            changed = true;
        }
        if (defaults.category && skill.category !== defaults.category) {
            skill.category = defaults.category;
            changed = true;
        }

        return changed;
    }

    normalizeName(value) {
        return String(value || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    // --- GAME LOGIC ---

    gainXp(xpAmount, goldAmount, domainId = null, options = {}) {
        const s = this.settings;
        const domainDamageMult = Number(options.domainDamageMult);
        const safeDomainDamageMult = Number.isFinite(domainDamageMult) && domainDamageMult > 0
            ? domainDamageMult
            : 1;

        // Apply phase XP multiplier (HUMAN 3.0)
        const currentPhase = determinePhase(s);
        const adjustedXP = calculateXPWithPhase(xpAmount, currentPhase);
        const phaseInfo = PHASES[currentPhase];

        s.xp += adjustedXP;
        s.gold += goldAmount;
        s.totalGoldEarned += goldAmount;

        // Reduce psychic entropy when completing tasks
        reduceEntropy(s, 5);

        if (domainId) {
            const domain = s.domains.find(d => d.id === domainId);
            if (domain) {
                domain.xp += adjustedXP;
                const domainXpNeeded = domain.level * 50;
                if (domain.xp >= domainXpNeeded) {
                    domain.level++;
                    domain.xp = 0;
                    domain.score = Math.min(100, domain.score + 2);
                    new Notice(`📈 ${domain.icon} ${domain.name} leveled up to ${domain.level}!`);
                }

                // Damage bosses linked to this domain (scaled by vow damage estandarte)
                const domainHit = Math.round(10 * safeDomainDamageMult);
                this.damageBossesForDomain(domainId, domainHit);
            }
        }

        const xpToNextLevel = s.level * 100;
        if (s.xp >= xpToNextLevel) {
            this.levelUp();
        } else if (!options.silentNotice) {
            // Show XP with phase multiplier info
            const multiplierText = phaseInfo.xpMultiplier > 1 ? ` (×${phaseInfo.xpMultiplier} ${phaseInfo.name})` : '';
            new Notice(`+${adjustedXP} XP${multiplierText} | +${goldAmount} Gold`);
        }

        this.saveSettings();
        this.checkAchievements();
    }

    levelUp() {
        const s = this.settings;
        const oldLevel = s.level;
        s.level++;
        s.xp = 0;
        s.maxHp += 10;
        s.hp = s.maxHp;

        // Grant skill points on level up
        if (!s.skillsSettings) {
            s.skillsSettings = JSON.parse(JSON.stringify(DEFAULT_SKILLS_SETTINGS));
        }
        const skillPointsGained = s.skillsSettings.skillPointsPerLevel || 1;
        s.skillsSettings.availableSkillPoints = (s.skillsSettings.availableSkillPoints || 0) + skillPointsGained;

        // Check for HUMAN tier advancement
        const oldDevLevel = getDevelopmentLevel(oldLevel);
        const newDevLevel = getDevelopmentLevel(s.level);

        // Log activity
        this.logActivity('level_up', `Reached Level ${s.level}!`, { newLevel: s.level, devLevel: newDevLevel, skillPointsGained });

        if (oldDevLevel !== newDevLevel) {
            // HUMAN tier advancement!
            const devInfo = DEVELOPMENT_LEVELS[newDevLevel];
            new Notice(`🌟 HUMAN ${newDevLevel} UNLOCKED! 🌟\n${devInfo.icon} ${devInfo.name} - ${devInfo.journey}\n+${skillPointsGained} Skill Point!`, 10000);
            this.logActivity('tier_up', `Advanced to HUMAN ${newDevLevel} - ${devInfo.name}!`, { tier: newDevLevel });
        } else {
            new Notice(`🎉 LEVEL UP! You are now Level ${s.level}!\n+${skillPointsGained} Skill Point`);
        }

        this.checkAchievements();
    }

    takeDamage(amount) {
        const s = this.settings;
        s.hp -= amount;
        if (s.hp <= 0) {
            s.hp = 0;
            new Notice(`💀 YOU FAINTED. Lost some XP.`);
            s.xp = Math.max(0, s.xp - 50);
            s.hp = Math.floor(s.maxHp / 2);
        } else {
            new Notice(`-${amount} HP`);
        }
        this.saveSettings();
    }

    heal(amount) {
        this.settings.hp = Math.min(this.settings.maxHp, this.settings.hp + amount);
        this.saveSettings();
    }

    showHabitRewardNotice({ xp, damage, contributions = [], vowService }) {
        const hasDamage = Number(damage) > 0;
        const hasXp = Number(xp) > 0;
        if (!hasDamage && !hasXp) return;

        const notice = new Notice('', 7000);
        const el = notice.noticeEl;
        el.empty();
        el.addClass('rpg-reward-notice');

        const formatMult = (m) => vowService.formatContributionLabel(m);

        if (hasDamage) {
            const block = el.createDiv({ cls: 'rpg-reward-block' });
            block.createDiv({
                cls: 'rpg-reward-main',
                text: `Has hecho ${damage} de daño`
            });
            if (contributions.length > 0) {
                const sub = block.createDiv({ cls: 'rpg-reward-sub' });
                contributions.forEach((c, i) => {
                    if (i > 0) sub.createSpan({ text: ', ' });
                    sub.createSpan({
                        text: `${c.title} ${formatMult(c.damageMultiplier)}`
                    });
                });
            }
        }

        if (hasXp) {
            const block = el.createDiv({ cls: 'rpg-reward-block' });
            block.createDiv({
                cls: 'rpg-reward-main',
                text: `Has ganado ${xp} xp`
            });
            if (contributions.length > 0) {
                const sub = block.createDiv({ cls: 'rpg-reward-sub rpg-reward-sub-banners' });
                contributions.forEach((c, i) => {
                    if (i > 0) {
                        sub.createSpan({ cls: 'rpg-reward-vow-sep', text: ', ' });
                    }
                    const chip = sub.createSpan({ cls: 'rpg-reward-vow-chip' });
                    const path = (c.imagePath || '').trim();
                    if (path) {
                        const file = this.app.vault.getAbstractFileByPath(path);
                        if (file) {
                            const img = chip.createEl('img', { cls: 'rpg-reward-vow-thumb' });
                            img.src = this.app.vault.adapter.getResourcePath(file.path);
                            img.alt = '';
                        }
                    }
                    chip.createSpan({
                        text: `${c.title} ${formatMult(c.xpMultiplier)}`
                    });
                });
            }
        }
    }

    async completeHabit(index) {
        const s = this.settings;
        const habit = s.habits[index];
        if (habit && !habit.completed) {
            habit.completed = true;
            habit.lastCompletedDate = new Date().toDateString();
            s.totalHabitsCompleted++;

            const diff = DIFFICULTY[habit.difficulty || 'medium'];
            const streakBonus = Math.min((habit.streak || 0) * 0.1, 1);
            let finalXp = Math.round(habit.xp * diff.multiplier * (1 + streakBonus));
            let finalGold = Math.round(habit.gold * diff.multiplier * (1 + streakBonus));

            const vowService = new VowService(this);
            const vowXpMult = vowService.getVowXpMultiplier({ domain: habit.domain });
            const vowDmgMult = vowService.getVowDamageMultiplier({ domain: habit.domain });
            finalXp = Math.round(finalXp * vowXpMult);
            finalGold = Math.round(finalGold * vowXpMult);
            const bossDamage = Math.round((Number(habit.bossDamage) || 10) * vowDmgMult);
            const contributions = vowService.listMatchingVowContributions({ domain: habit.domain });

            // Log activity
            this.logActivity('habit_complete', habit.name, {
                xp: finalXp,
                gold: finalGold,
                streak: habit.streak || 0,
                linkedSkillIds: habit.linkedSkillIds || [],
                linkedBossIds: habit.linkedBossIds || [],
                bossDamage,
                vowXpMult,
                vowDmgMult
            });

            const skillRewards = [];
            if (Array.isArray(habit.linkedSkillIds) && habit.linkedSkillIds.length > 0) {
                const skillService = new SkillService(this);
                const skillXp = habit.skillXp || 10;

                habit.linkedSkillIds.forEach(skillId => {
                    const result = skillService.addSkillXp(skillId, skillXp);
                    if (!result?.skill) return;

                    skillRewards.push({
                        name: result.skill.name,
                        xp: skillXp,
                        levelsGained: result.levelsGained || 0,
                        level: result.skill.level
                    });
                });
            }

            if (skillRewards.length > 0) {
                const rewardText = skillRewards.map(reward =>
                    `${reward.name} +${reward.xp} XP${reward.levelsGained > 0 ? ` (Lv. ${reward.level})` : ''}`
                ).join(', ');
                new Notice(`Spell XP: ${rewardText}`);
            }

            let dealtBossDamage = 0;
            if (Array.isArray(habit.linkedBossIds) && habit.linkedBossIds.length > 0) {
                for (const bossId of habit.linkedBossIds) {
                    const bossIndex = (s.bossFights || []).findIndex(boss => boss.id === bossId && !boss.defeated);
                    if (bossIndex >= 0) {
                        await this.damageBoss(bossIndex, bossDamage);
                        dealtBossDamage = bossDamage;
                    }
                }
            }

            this.gainXp(finalXp, finalGold, habit.domain, {
                domainDamageMult: vowDmgMult,
                silentNotice: true
            });
            this.showHabitRewardNotice({
                xp: finalXp,
                damage: dealtBossDamage,
                contributions,
                vowService
            });
        }
    }

    getTogglAuthHeader() {
        const token = (this.settings.togglApiToken || '').trim();
        if (!token) return null;
        return `Basic ${btoa(`${token}:api_token`)}`;
    }

    async togglRequest(method, path, body = null) {
        const auth = this.getTogglAuthHeader();
        if (!auth) throw new Error('Missing togglApiToken');
        const options = {
            url: `https://api.track.toggl.com${path}`,
            method,
            headers: {
                'Authorization': auth,
                'Content-Type': 'application/json'
            }
        };
        if (body != null) {
            options.body = typeof body === 'string' ? body : JSON.stringify(body);
        }

        let response;
        try {
            response = await requestUrl(options);
        } catch (e) {
            const status = e?.status || e?.statusCode || '';
            const detail = (e?.message || String(e)).slice(0, 180);
            throw new Error(`Toggl ${method} ${path} → ${status || 'error'}: ${detail}`);
        }

        if (response.status >= 400) {
            const detail = (response.text || '').slice(0, 180);
            throw new Error(
                `Toggl ${method} ${path} → ${response.status}${detail ? `: ${detail}` : ''}`
            );
        }
        return response.json;
    }

    async resolveTogglProjectId(projectName, workspaceId) {
        if (!projectName) return null;
        const projects = await this.togglRequest(
            'GET',
            `/api/v9/workspaces/${workspaceId}/projects`
        );
        const list = Array.isArray(projects) ? projects : [];
        const hit = list.find(p => (p.name || '').toLowerCase() === projectName.toLowerCase());
        return hit ? hit.id : null;
    }

    async stopCurrentTogglTimer(workspaceId) {
        let current = null;
        try {
            current = await this.togglRequest('GET', '/api/v9/me/time_entries/current');
        } catch (e) {
            return null;
        }
        if (!current || !current.id) return null;
        const wid = workspaceId || current.workspace_id;
        return await this.togglRequest(
            'PATCH',
            `/api/v9/workspaces/${wid}/time_entries/${current.id}/stop`
        );
    }

    async startTogglTimer({ workspaceId, projectId, description }) {
        const payload = {
            created_with: 'soulhy',
            description: description || '',
            duration: -1,
            start: new Date().toISOString(),
            workspace_id: Number(workspaceId),
            billable: false
        };
        if (projectId) payload.project_id = Number(projectId);
        return await this.togglRequest(
            'POST',
            `/api/v9/workspaces/${workspaceId}/time_entries`,
            payload
        );
    }

    async removeHabit(index) {
        const habit = this.settings.habits[index];
        if (!habit) return;
        this.dismissNativeHabitName(habit.name);
        this.settings.habits.splice(index, 1);
        await this.saveSettings();
    }

    async completeQuest(index) {
        const s = this.settings;
        const quest = s.quests[index];
        if (quest && !quest.completed) {
            if (quest.kind === 'skill-challenge' && quest.skillNodeId) {
                if (!this.skillTreeService) {
                    this.skillTreeService = new SkillTreeService(this);
                }
                const node = this.skillTreeService.getNode(quest.skillNodeId);
                if (node && !this.skillTreeService.isNodeUnlocked(node)) {
                    new Notice('Completa los prerequisitos del nodo antes de este reto.');
                    return;
                }
            }

            quest.completed = true;
            quest.completedDate = new Date().toISOString();
            s.totalQuestsCompleted++;

            const diff = DIFFICULTY[quest.difficulty || 'medium'];
            let finalXp = Math.round(quest.xp * diff.multiplier);
            let finalGold = Math.round(quest.gold * diff.multiplier);

            const vowService = new VowService(this);
            const vowXpMult = vowService.getVowXpMultiplier({
                school: quest.school,
                domain: quest.domain
            });
            const vowDmgMult = vowService.getVowDamageMultiplier({
                school: quest.school,
                domain: quest.domain
            });
            finalXp = Math.round(finalXp * vowXpMult);
            finalGold = Math.round(finalGold * vowXpMult);

            // Check for Flow State bonus (HUMAN 3.0)
            const flowState = checkFlowState(quest.difficulty || 'medium', s.level);
            if (flowState.inFlow) {
                finalXp = Math.round(finalXp * 1.25); // 25% bonus for flow state
                new Notice(`🌊 ${flowState.message}`);
            }

            const baseBossDamage = Number(quest.bossDamage) || 10;
            const bossDamage = Math.round(baseBossDamage * vowDmgMult);

            // Log activity
            this.logActivity('quest_complete', quest.name, {
                xp: finalXp,
                gold: finalGold,
                difficulty: quest.difficulty || 'medium',
                inFlow: flowState.inFlow,
                kind: quest.kind || 'standard',
                skillNodeId: quest.skillNodeId || null,
                school: quest.school || null,
                linkedBossIds: quest.linkedBossIds || [],
                bossDamage,
                vowXpMult,
                vowDmgMult
            });

            if (!this.skillTreeService) {
                this.skillTreeService = new SkillTreeService(this);
            }

            const treeResult = this.skillTreeService.applyQuestCompletion(quest);
            if (treeResult?.leveledUp) {
                new Notice(`Skill Tree: ${treeResult.node.name} reached ${treeResult.node.currentLevel}/${treeResult.node.maxLevel}`);
            }
            if (treeResult?.acquired) {
                new Notice(`Skill acquired: ${treeResult.node.name}`);
            }

            if (Array.isArray(quest.linkedBossIds) && quest.linkedBossIds.length > 0) {
                for (const bossId of quest.linkedBossIds) {
                    const bossIndex = (s.bossFights || []).findIndex(boss => boss.id === bossId && !boss.defeated);
                    if (bossIndex >= 0) {
                        await this.damageBoss(bossIndex, bossDamage);
                    }
                }
            }

            this.gainXp(finalXp, finalGold, quest.domain, { domainDamageMult: vowDmgMult });
            new Notice(`⚔️ Quest Complete: ${quest.name}!`);
            if (vowXpMult !== 1 || vowDmgMult !== 1) {
                const xpLabel = vowService.formatVowMultiplier(vowXpMult);
                const dmgLabel = vowService.formatVowMultiplier(vowDmgMult);
                new Notice(`Estandarte: ${xpLabel || '×1'} XP · ${dmgLabel || '×1'} daño`);
            }

            if (!this.questEventService) {
                this.questEventService = new QuestEventService(this);
            }
            const closed = this.questEventService.onQuestCompleted(quest.id);
            if (closed?.flower) {
                new Notice(`🌸 Desbloqueaste: ${closed.flower.name}`);
            } else if (closed?.event) {
                new Notice(`🗺️ Roadmap completado: ${closed.event.name}`);
            }
            await this.saveSettings();
        }
    }

    async removeQuest(index) {
        this.settings.quests.splice(index, 1);
        await this.saveSettings();
    }

    async triggerBadHabit(index) {
        const s = this.settings;
        const habit = s.badHabits[index];
        if (habit) {
            habit.triggerCount++;
            s.gold = Math.max(0, s.gold - habit.goldPenalty);
            this.takeDamage(habit.hpCost);

            // Increase psychic entropy (HUMAN 3.0)
            s.psychicEntropy = Math.min(100, (s.psychicEntropy || 0) + 10);

            // Log activity
            this.logActivity('bad_habit', habit.name, {
                hpLost: habit.hpCost,
                goldLost: habit.goldPenalty,
                triggerCount: habit.triggerCount
            });

            new Notice(`😔 -${habit.hpCost} HP | -${habit.goldPenalty}g | +10 Entropy`);
            await this.saveSettings();
        }
    }

    async removeBadHabit(index) {
        this.settings.badHabits.splice(index, 1);
        await this.saveSettings();
    }

    // ============================================================================
    // ACTIVITY LOG SYSTEM
    // ============================================================================
    logActivity(category, description, details = {}) {
        const s = this.settings;
        const activity = {
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
            category: category,
            description: description,
            details: details
        };

        // No artificial cap — monthly rollup moves older months into activityLogArchives
        s.activityLog = [activity, ...(s.activityLog || [])];
    }

    // ============================================================================
    // INN/HOTEL RECOVERY SYSTEM
    // ============================================================================
    async restAtInn(tierId) {
        const s = this.settings;
        const inn = INN_TIERS.find(i => i.id === tierId);

        if (!inn) {
            new Notice('❌ Invalid inn tier!');
            return false;
        }

        if (s.gold < inn.cost) {
            new Notice(`❌ Not enough gold! Need ${inn.cost}g`);
            return false;
        }

        if (s.hp >= s.maxHp) {
            new Notice('❤️ You are already at full health!');
            return false;
        }

        s.gold -= inn.cost;
        const oldHp = s.hp;
        s.hp = Math.min(s.maxHp, s.hp + inn.hpRecover);
        const actualRecovery = s.hp - oldHp;

        // Log activity
        this.logActivity('inn_rest', `Rested at ${inn.name}`, {
            hpRecovered: actualRecovery,
            goldSpent: inn.cost
        });

        // Reduce entropy (rest reduces chaos)
        s.psychicEntropy = Math.max(0, (s.psychicEntropy || 0) - 15);

        await this.saveSettings();
        new Notice(`${inn.name}: +${actualRecovery} HP | -${inn.cost}g | -15 Entropy`);
        return true;
    }

    // ============================================================================
    // KNOWLEDGE TOMES
    // ============================================================================
    slugifyTomeId(name) {
        return String(name || '')
            .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
            .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
            .replace(/[^a-zA-Z0-9]+/g, '-')
            .toLowerCase()
            .replace(/^-+|-+$/g, '');
    }

    humanizeTomeName(name) {
        return String(name || '')
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
            .replace(/[_-]+/g, ' ')
            .trim();
    }

    ensureTomesCatalog() {
        const folder = 'RpgImages/Loot/Tomes/Flats';
        if (!Array.isArray(this.settings.tomes)) this.settings.tomes = [];

        const byId = new Map(this.settings.tomes.filter(t => t?.id).map(t => [t.id, t]));
        const files = this.app.vault.getFiles().filter(file =>
            file.path.replace(/\\/g, '/').startsWith(`${folder}/`) &&
            /_Flat_16x16\.png$/i.test(file.name)
        );

        let changed = false;
        files.sort((a, b) => a.name.localeCompare(b.name)).forEach(file => {
            const base = file.basename.replace(/_Flat_16x16$/i, '');
            const id = this.slugifyTomeId(base);
            if (!id) return;

            const existing = byId.get(id);
            if (existing) {
                if (existing.flatPath !== file.path) {
                    existing.flatPath = file.path;
                    changed = true;
                }
                if (!existing.name) {
                    existing.name = this.humanizeTomeName(base);
                    changed = true;
                }
            } else {
                const tome = {
                    id,
                    name: this.humanizeTomeName(base),
                    flatPath: file.path,
                    description: '',
                    bossId: null,
                    unlocked: false,
                    unlockedAt: null,
                    damageReport: null
                };
                this.settings.tomes.push(tome);
                byId.set(id, tome);
                changed = true;
            }
        });

        this.settings.tomes.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        return changed;
    }

    getTomeById(tomeId) {
        if (!tomeId) return null;
        return (this.settings.tomes || []).find(t => t.id === tomeId) || null;
    }

    getAvailableTomesForBoss(bossId) {
        const bossKey = bossId != null ? String(bossId) : null;
        return (this.settings.tomes || []).filter(tome =>
            !tome.bossId || (bossKey && String(tome.bossId) === bossKey)
        );
    }

    assignTomeToBoss(bossId, tomeId, description) {
        const boss = (this.settings.bossFights || []).find(b => String(b.id) === String(bossId));
        if (!boss) return false;

        if (boss.tomeId && boss.tomeId !== tomeId) {
            const previous = this.getTomeById(boss.tomeId);
            if (previous && String(previous.bossId) === String(bossId)) {
                previous.bossId = null;
            }
        }

        if (!tomeId) {
            boss.tomeId = null;
            return true;
        }

        const tome = this.getTomeById(tomeId);
        if (!tome) return false;

        if (tome.bossId && String(tome.bossId) !== String(bossId)) {
            const otherBoss = (this.settings.bossFights || []).find(b => String(b.id) === String(tome.bossId));
            if (otherBoss) otherBoss.tomeId = null;
        }

        tome.bossId = bossId;
        boss.tomeId = tomeId;
        if (description !== undefined) {
            tome.description = description;
        }
        return true;
    }

    getTomeDamageBreakdown(bossId) {
        const bossKey = String(bossId);
        const quests = {};
        const habits = {};

        const add = (map, name, damage) => {
            if (!name || !damage) return;
            map[name] = (map[name] || 0) + Number(damage);
        };

        (this.settings.activityLog || []).forEach(ev => {
            const ids = (ev.details?.linkedBossIds || []).map(String);
            if (!ids.includes(bossKey)) return;
            const dmg = Number(ev.details?.bossDamage) || 0;
            if (ev.category === 'quest_complete') add(quests, ev.description, dmg);
            else if (ev.category === 'habit_complete') add(habits, ev.description, dmg);
        });

        Object.values(this.settings.activityLogArchives || {}).forEach(archive => {
            (archive.habitSummaries || []).forEach(item => {
                const dmg = item.bossDamageByBossId?.[bossKey] ?? item.bossDamageByBossId?.[bossId];
                add(habits, item.name, dmg);
            });
            (archive.questSummaries || []).forEach(item => {
                const dmg = item.bossDamageByBossId?.[bossKey] ?? item.bossDamageByBossId?.[bossId];
                add(quests, item.name, dmg);
            });
        });

        const questEntries = Object.entries(quests).map(([name, damage]) => ({ name, damage }));
        const habitEntries = Object.entries(habits).map(([name, damage]) => ({ name, damage }));
        return {
            questTotal: questEntries.reduce((sum, row) => sum + row.damage, 0),
            habitTotal: habitEntries.reduce((sum, row) => sum + row.damage, 0),
            quests: questEntries,
            habits: habitEntries
        };
    }

    unlockTomeForBoss(boss) {
        if (!boss?.tomeId || !bossUsesTome(boss.tier)) return null;
        const tome = this.getTomeById(boss.tomeId);
        if (!tome) return null;

        tome.unlocked = true;
        tome.unlockedAt = new Date().toISOString();
        tome.bossId = boss.id;
        tome.damageReport = this.getTomeDamageBreakdown(boss.id);
        return tome;
    }

    ensureFlowersCatalog() {
        const folder = 'RpgImages/Loot/Flowers';
        if (!Array.isArray(this.settings.flowers)) this.settings.flowers = [];

        const byId = new Map(this.settings.flowers.filter(f => f?.id).map(f => [f.id, f]));
        const files = this.app.vault.getFiles().filter(file => {
            const p = file.path.replace(/\\/g, '/');
            return p.startsWith(`${folder}/`) && /\.(png|jpe?g|gif|webp|svg)$/i.test(file.name);
        });

        let changed = false;
        files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).forEach(file => {
            const id = this.slugifyTomeId(file.basename);
            if (!id) return;

            const existing = byId.get(id);
            if (existing) {
                if (existing.flatPath !== file.path) {
                    existing.flatPath = file.path;
                    changed = true;
                }
                if (!existing.name) {
                    existing.name = this.humanizeTomeName(file.basename);
                    changed = true;
                }
            } else {
                const flower = {
                    id,
                    name: this.humanizeTomeName(file.basename.replace(/([a-zA-Z])(\d+)/g, '$1 $2')),
                    flatPath: file.path,
                    description: '',
                    bossId: null,
                    roadmapEventId: null,
                    unlocked: false,
                    unlockedAt: null,
                    damageReport: null
                };
                this.settings.flowers.push(flower);
                byId.set(id, flower);
                changed = true;
            }
        });

        this.settings.flowers.sort((a, b) =>
            (a.name || '').localeCompare(b.name || '', undefined, { numeric: true })
        );
        return changed;
    }

    getFlowerById(flowerId) {
        if (!flowerId) return null;
        return (this.settings.flowers || []).find(f => f.id === flowerId) || null;
    }

    getAvailableFlowersForBoss(bossId) {
        const bossKey = bossId != null ? String(bossId) : null;
        return (this.settings.flowers || []).filter(flower =>
            !flower.bossId || (bossKey && String(flower.bossId) === bossKey)
        );
    }

    /** Flowers available for roadmap/campaign picker (not locked to another boss unless already unlocked). */
    getAvailableFlowersForLoot(currentFlowerId = null) {
        return (this.settings.flowers || []).filter(flower => {
            if (currentFlowerId && flower.id === currentFlowerId) return true;
            if (flower.unlocked) return true;
            if (!flower.bossId && !flower.roadmapEventId) return true;
            return false;
        });
    }

    assignFlowerToBoss(bossId, flowerId, description) {
        const boss = (this.settings.bossFights || []).find(b => String(b.id) === String(bossId));
        if (!boss) return false;

        if (boss.flowerId && boss.flowerId !== flowerId) {
            const previous = this.getFlowerById(boss.flowerId);
            if (previous && String(previous.bossId) === String(bossId)) {
                previous.bossId = null;
            }
        }

        if (!flowerId) {
            boss.flowerId = null;
            return true;
        }

        const flower = this.getFlowerById(flowerId);
        if (!flower) return false;

        if (flower.bossId && String(flower.bossId) !== String(bossId)) {
            const otherBoss = (this.settings.bossFights || []).find(b => String(b.id) === String(flower.bossId));
            if (otherBoss) otherBoss.flowerId = null;
        }

        flower.bossId = bossId;
        boss.flowerId = flowerId;
        if (description !== undefined) {
            flower.description = description;
        }
        return true;
    }

    unlockFlowerForBoss(boss) {
        if (!boss?.flowerId || bossUsesTome(boss.tier)) return null;
        const flower = this.getFlowerById(boss.flowerId);
        if (!flower) return null;

        flower.unlocked = true;
        flower.unlockedAt = new Date().toISOString();
        flower.bossId = boss.id;
        flower.damageReport = this.getTomeDamageBreakdown(boss.id);
        return flower;
    }

    // ============================================================================
    // BOSS FIGHT SYSTEM
    // ============================================================================
    async damageBoss(bossIndex, damage) {
        const s = this.settings;
        const boss = s.bossFights[bossIndex];

        if (!boss || boss.defeated) return;

        boss.currentHp = Math.max(0, boss.currentHp - damage);

        // Log activity
        this.logActivity('boss_damage', `Dealt ${damage} damage to ${boss.name}`, {
            damage,
            remaining: boss.currentHp
        });

        // Check if boss is defeated
        if (boss.currentHp <= 0) {
            boss.defeated = true;
            boss.defeatedAt = new Date().toISOString();
            s.totalBossesDefeated = (s.totalBossesDefeated || 0) + 1;

            // Rewards for defeating boss
            const xpReward = boss.maxHp * 2;
            const goldReward = boss.maxHp;

            s.xp += xpReward;
            s.gold += goldReward;

            const unlockedTome = this.unlockTomeForBoss(boss);
            const unlockedFlower = this.unlockFlowerForBoss(boss);
            const unlockedLoot = unlockedTome || unlockedFlower;

            this.logActivity('boss_defeated', `Defeated ${boss.name}!`, {
                xp: xpReward,
                gold: goldReward,
                tomeId: unlockedTome?.id || null,
                flowerId: unlockedFlower?.id || null
            });

            let lootLine = '';
            if (unlockedTome) lootLine = `\n📖 Tomo desbloqueado: ${unlockedTome.name}`;
            else if (unlockedFlower) lootLine = `\n🌸 Flor desbloqueada: ${unlockedFlower.name}`;

            new Notice(
                unlockedLoot
                    ? `🎉 BOSS DEFEATED: ${boss.name}!\n+${xpReward} XP | +${goldReward}g${lootLine}`
                    : `🎉 BOSS DEFEATED: ${boss.name}!\n+${xpReward} XP | +${goldReward}g`
            );
            this.checkAchievements();
        } else {
            new Notice(`⚔️ ${boss.name} takes ${damage} damage! (${boss.currentHp}/${boss.maxHp} HP remaining)`);
        }

        await this.saveSettings();
    }

    // Damage bosses when completing domain tasks
    damageBossesForDomain(domainId, baseDamage = 10) {
        const s = this.settings;
        const activeBosses = (s.bossFights || []).filter(b => !b.defeated && b.domain === domainId);

        activeBosses.forEach((boss, idx) => {
            const bossIndex = s.bossFights.indexOf(boss);
            this.damageBoss(bossIndex, baseDamage);
        });
    }

    // ============================================================================
    // PENALTY SYSTEM (Weekly check for negative gold)
    // ============================================================================
    checkWeeklyPenalty() {
        const s = this.settings;
        if (!s.penaltyEnabled) return;

        const now = new Date();
        const lastCheck = s.lastPenaltyCheck ? new Date(s.lastPenaltyCheck) : null;

        // Check if a week has passed
        if (lastCheck) {
            const weekInMs = 7 * 24 * 60 * 60 * 1000;
            if (now - lastCheck < weekInMs) return;
        }

        // Apply penalty if gold is negative
        if (s.gold < 0) {
            const penalty = Math.min(Math.abs(s.gold), 20); // Max 20 HP penalty
            this.takeDamage(penalty);
            this.logActivity('damage', `Weekly debt penalty`, { hpLost: penalty, debt: s.gold });
            new Notice(`💀 Weekly Penalty: -${penalty} HP for ${s.gold}g debt!`);
        }

        s.lastPenaltyCheck = now.toISOString();
        this.saveSettings();
    }

    // ============================================================================
    // NPC INTERACTION
    // ============================================================================
    getNPCDialogue(npcId) {
        const npc = this.settings.npcs.find(n => n.id === npcId) || DEFAULT_NPCS.find(n => n.id === npcId);
        return npc ? npc.dialogue : "...";
    }

    getNPCQuestSuggestion(npcId) {
        const s = this.settings;
        const npc = DEFAULT_NPCS.find(n => n.id === npcId);
        if (!npc) return null;

        // Find lowest scoring domain that this NPC covers
        const relevantDomains = s.domains.filter(d => npc.questTypes.includes(d.id));
        if (relevantDomains.length === 0) return null;

        const lowestDomain = relevantDomains.reduce((a, b) => a.score < b.score ? a : b);

        // Generate quest suggestion based on domain
        const suggestions = {
            health: ['Go for a 30-minute walk', 'Drink 8 glasses of water today', 'Do 20 push-ups', 'Sleep before 11 PM'],
            education: ['Read for 30 minutes', 'Complete an online lesson', 'Learn 10 new vocabulary words', 'Watch an educational video'],
            psychologicalWellbeing: ['Meditate for 10 minutes', 'Write 3 things you are grateful for', 'Call a friend', 'Take a digital detox hour'],
            timeUse: ['Plan tomorrow with time blocks', 'Complete your MIT (Most Important Task)', 'Declutter one area', 'Review weekly goals'],
            communityVitality: ['Help someone today', 'Send an appreciation message', 'Attend a community event', 'Volunteer for an hour'],
            livingStandards: ['Review your budget', 'Save $10 today', 'Learn about investing', 'Track all expenses today'],
            ecologicalAwareness: ['Use reusable bags', 'Plant something', 'Reduce water usage', 'Walk instead of driving'],
            culturalResilience: ['Practice a traditional skill', 'Cook a cultural dish', 'Share a story from your heritage', 'Learn about your ancestry'],
            goodGovernance: ['Set clear boundaries', 'Make a decision you have been avoiding', 'Organize your workspace', 'Create a personal policy']
        };

        const domainSuggestions = suggestions[lowestDomain.id] || ['Complete a meaningful task'];
        const randomSuggestion = domainSuggestions[Math.floor(Math.random() * domainSuggestions.length)];

        return {
            npc: npc,
            domain: lowestDomain,
            questName: randomSuggestion,
            xp: 15 + Math.floor(Math.random() * 10),
            gold: 5 + Math.floor(Math.random() * 5)
        };
    }

    async buyReward(index) {
        const s = this.settings;
        const reward = s.rewards[index];
        if (s.gold >= reward.cost) {
            s.gold -= reward.cost;

            // Log activity
            this.logActivity('shop_purchase', reward.name, { cost: reward.cost });

            new Notice(`🎁 Purchased: ${reward.name}!`);
            await this.saveSettings();
        } else {
            new Notice(`Not enough gold!`);
        }
    }

    async removeReward(index) {
        this.settings.rewards.splice(index, 1);
        await this.saveSettings();
    }

    // ============================================================================
    // JOURNAL INTELLIGENCE SYSTEM
    // ============================================================================

    async syncJournals() {
        const js = this.settings.journalSettings;
        if (!js.enabled) {
            new Notice('📓 Journal Intelligence is disabled. Enable it in settings.');
            return;
        }

        // Initialize aiService if API key exists
        const aiService = this.settings.ai?.openRouterApiKey ? new AIService(this) : null;

        const analyzer = new JournalAnalyzer(this);
        // Set aiService on the plugin temporarily for the analyzer to use
        this.aiService = aiService;

        const newNotes = await analyzer.getNewNotes();

        if (newNotes.length === 0) {
            new Notice('📓 No new journal entries to sync');
            return;
        }

        new Notice(`📓 Analyzing ${newNotes.length} journal entries...`);

        let totalXP = 0;
        let totalGold = 0;
        let totalHPChange = 0;
        const domainImpacts = {};
        const recentAnalysis = [];

        for (const note of newNotes) {
            try {
                const analysis = await analyzer.analyzeNote(note);

                // Calculate rewards from analysis
                if (analysis.ai) {
                    // AI analysis available - use its suggestions
                    totalXP += analysis.ai.suggestedXP || 0;
                    totalHPChange += analysis.ai.suggestedHPChange || 0;

                    // Apply domain impacts
                    for (const [domain, score] of Object.entries(analysis.ai.domains || {})) {
                        if (score > 0) {
                            domainImpacts[domain] = (domainImpacts[domain] || 0) + score;
                        }
                    }

                    // Store for recent analysis display
                    recentAnalysis.push({
                        fileName: analysis.fileName,
                        sentiment: analysis.ai.sentiment || 0,
                        achievements: analysis.ai.achievements || [],
                        challenges: analysis.ai.challenges || [],
                        xp: analysis.ai.suggestedXP || 0,
                        date: analysis.modifiedDate
                    });
                } else {
                    // Offline analysis only
                    const sentiment = analysis.offline.sentiment;

                    // XP from positive sentiment
                    totalXP += Math.max(0, sentiment.score * 5);

                    // HP change from sentiment
                    if (sentiment.score < -2) {
                        totalHPChange -= Math.min(20, Math.abs(sentiment.score) * 2);
                    } else if (sentiment.score > 2) {
                        totalHPChange += Math.min(10, sentiment.score);
                    }

                    // Domain impacts from keyword matches
                    for (const [domain, data] of Object.entries(analysis.offline.domainScores)) {
                        if (data.count > 0) {
                            domainImpacts[domain] = (domainImpacts[domain] || 0) + data.count * 2;
                        }
                    }

                    // Store for recent analysis display
                    recentAnalysis.push({
                        fileName: analysis.fileName,
                        sentiment: sentiment.score,
                        positiveWords: sentiment.positiveWords,
                        negativeWords: sentiment.negativeWords,
                        xp: Math.max(0, sentiment.score * 5),
                        date: analysis.modifiedDate
                    });
                }

                // Gold from word count (journaling effort)
                totalGold += Math.floor(analysis.wordCount / 100);

                // Log to activity
                this.logActivity('journal_sync', `Analyzed: ${analysis.fileName}`, {
                    wordCount: analysis.wordCount,
                    sentiment: analysis.offline?.sentiment?.score || (analysis.ai?.sentiment || 0),
                    hasAI: !!analysis.ai
                });

                // Create embedding for semantic search (if enabled and API key available)
                if (this.settings.ai?.embeddingEnabled && this.settings.ai?.openRouterApiKey) {
                    try {
                        const embeddingService = new EmbeddingService(this);
                        const content = await this.app.vault.read(note);
                        const embeddingData = await embeddingService.embedJournalEntry(
                            note.path,
                            note.basename,
                            content,
                            analysis.modifiedDate
                        );

                        // Store or update embedding
                        const existingIdx = js.embeddings.findIndex(e => e.filePath === note.path);
                        if (existingIdx >= 0) {
                            js.embeddings[existingIdx] = embeddingData;
                        } else {
                            js.embeddings.push(embeddingData);
                        }
                    } catch (embErr) {
                        console.log(`Embedding skipped for ${note.basename}:`, embErr.message);
                    }
                }

            } catch (e) {
                console.error(`Error analyzing note ${note.path}:`, e);
            }
        }

        const s = this.settings;

        // Apply XP and Gold
        if (totalXP > 0 || totalGold > 0) {
            this.gainXp(totalXP, totalGold);
        }

        // Apply HP changes
        if (totalHPChange < 0) {
            this.takeDamage(Math.abs(totalHPChange));
        } else if (totalHPChange > 0) {
            s.hp = Math.min(s.maxHp, s.hp + totalHPChange);
        }

        // Apply domain score changes (gradual, capped at ±5 per sync)
        for (const [domainId, impact] of Object.entries(domainImpacts)) {
            const domain = s.domains.find(d => d.id === domainId);
            if (domain) {
                const change = Math.min(5, Math.max(-5, impact / newNotes.length));
                domain.score = Math.min(100, Math.max(0, domain.score + Math.round(change)));
            }
        }

        // Skill Discovery from journals (if enabled and API key available)
        let skillsDiscovered = 0;
        let skillsLeveledUp = 0;
        const apiKey = getActiveApiKey(this.settings);

        // Ensure skillsSettings exists with defaults
        if (!this.settings.skillsSettings) {
            this.settings.skillsSettings = { ...DEFAULT_SKILLS_SETTINGS };
        }

        const autoDiscovery = this.settings.skillsSettings.autoDiscovery !== false; // Default true
        console.log('Skill Discovery Check:', { autoDiscovery, hasApiKey: !!apiKey, notesCount: newNotes.length });

        if (autoDiscovery && apiKey) {
            new Notice('🎯 Discovering skills from journals...');
            const skillService = new SkillService(this);

            for (const note of newNotes) {
                try {
                    const content = await this.app.vault.read(note);
                    console.log(`Analyzing skills in: ${note.basename} (${content.length} chars)`);

                    const discovered = await skillService.discoverSkillsFromJournal(content, note.basename);
                    console.log(`Found ${discovered.length} skills in ${note.basename}:`, discovered);

                    if (discovered.length > 0) {
                        const results = await skillService.processDiscoveredSkills(discovered);

                        for (const result of results) {
                            if (result.action === 'discovered') {
                                skillsDiscovered++;
                                this.logActivity('skill_discovered', `Discovered skill: ${result.skill.name}`, {
                                    category: result.skill.category
                                });
                                new Notice(`🎯 New skill discovered: ${result.skill.name}`);
                            } else if (result.levelsGained > 0) {
                                skillsLeveledUp += result.levelsGained;
                                this.logActivity('skill_levelup', `${result.skill.name} leveled up!`, {
                                    newLevel: result.skill.level
                                });
                            }
                        }
                    }
                } catch (skillErr) {
                    console.error(`Skill discovery error for ${note.basename}:`, skillErr);
                }
            }
        } else {
            console.log('Skill discovery skipped:', { autoDiscovery, hasApiKey: !!apiKey });
        }

        // Update journal settings
        js.lastSyncDate = new Date().toISOString();
        js.recentAnalysis = recentAnalysis.slice(0, 10); // Keep last 10

        await this.saveSettings();
        this.refreshViews();

        // Show summary with skills info
        const hpText = totalHPChange >= 0 ? `+${totalHPChange}` : totalHPChange;
        let summary = `📓 Journal Sync Complete!\n+${totalXP} XP, +${totalGold} Gold\nHP: ${hpText}`;
        if (skillsDiscovered > 0 || skillsLeveledUp > 0) {
            summary += `\n🎯 Skills: ${skillsDiscovered > 0 ? `+${skillsDiscovered} new` : ''}${skillsDiscovered > 0 && skillsLeveledUp > 0 ? ', ' : ''}${skillsLeveledUp > 0 ? `${skillsLeveledUp} level ups` : ''}`;
        }
        new Notice(summary);
    }

    checkAchievements() {
        const s = this.settings;
        let unlocked = false;

        s.achievements.forEach(ach => {
            if (ach.unlocked) return;

            let shouldUnlock = false;

            switch (ach.id) {
                case 'first_habit':
                    shouldUnlock = s.totalHabitsCompleted >= 1;
                    break;
                case 'level_5':
                    shouldUnlock = s.level >= 5;
                    break;
                case 'level_10':
                    shouldUnlock = s.level >= 10;
                    break;
                case 'streak_7':
                    shouldUnlock = s.habits.some(h => h.streak >= 7 || h.bestStreak >= 7);
                    break;
                case 'streak_30':
                    shouldUnlock = s.habits.some(h => h.streak >= 30 || h.bestStreak >= 30);
                    break;
                case 'gold_500':
                    shouldUnlock = s.totalGoldEarned >= 500;
                    break;
                case 'habits_10':
                    shouldUnlock = s.habits.length >= 10;
                    break;
                case 'quests_5':
                    shouldUnlock = s.totalQuestsCompleted >= 5;
                    break;
                case 'character_created':
                    shouldUnlock = s.characterProfile?.assessmentComplete === true;
                    break;
                case 'all_domains_50':
                    shouldUnlock = s.domains.every(d => d.score >= 50);
                    break;
                case 'ai_coach_first':
                    shouldUnlock = (s.ai?.chatHistory?.length || 0) > 0;
                    break;
                case 'ai_quests_5':
                    shouldUnlock = (s.aiQuestsGenerated || 0) >= 5;
                    break;
            }

            if (shouldUnlock) {
                ach.unlocked = true;
                s.gold += ach.reward;
                s.totalGoldEarned += ach.reward;
                new Notice(`🏆 Achievement Unlocked: ${ach.name}! +${ach.reward}g`);
                unlocked = true;
            }
        });

        if (unlocked) {
            this.saveSettings();
            this.refreshViews();
        }
    }

    updateStatusBar() {
        const s = this.settings;
        if (this.statusBarItem) {
            const name = s.characterProfile?.name ? `${s.characterProfile.name} ` : '';
            this.statusBarItem.setText(`${name}Lv${s.level} | ❤️${s.hp} | 💰${s.gold}`);
        }
    }

    refreshViews() {
        this.app.workspace.getLeavesOfType(VIEW_TYPE_HERO).forEach((leaf) => {
            if (leaf.view instanceof HeroView) leaf.view.render();
        });
    }

    async activateView() {
        const { workspace } = this.app;
        let leaf = workspace.getLeavesOfType(VIEW_TYPE_HERO)[0];
        if (!leaf) {
            leaf = workspace.getRightLeaf(false) || workspace.getLeaf('tab');
            if (leaf) {
                await leaf.setViewState({ type: VIEW_TYPE_HERO, active: true });
            }
        }
        if (leaf) workspace.revealLeaf(leaf);
    }
};
