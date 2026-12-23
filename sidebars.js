// @ts-check

const sidebars = {
  intelligenceSidebar: [
    {
      type: 'category',
      label: 'Tutorial: A support desk',
      collapsed: false,
      link: { type: 'doc', id: 'tutorial/index' },
      items: [
        {
          type: 'category',
          label: 'Part 1: Build it',
          collapsed: false,
          items: [
            'tutorial/setup',
            'tutorial/intelligent-service',
            'tutorial/anatomy-of-a-call',
            'tutorial/prompts-as-configuration',
            'tutorial/swap-and-test'
          ]
        },
        {
          type: 'category',
          label: 'Part 2: Understand it',
          collapsed: false,
          items: ['tutorial/choose', 'tutorial/judge', 'tutorial/extract', 'tutorial/meaning-and-action']
        },
        {
          type: 'category',
          label: 'Part 3: Talk and act',
          collapsed: false,
          items: ['tutorial/remember', 'tutorial/stream', 'tutorial/act']
        },
        {
          type: 'category',
          label: 'Part 4: Know things',
          collapsed: false,
          items: [
            'tutorial/documents-as-context',
            'tutorial/embeddings',
            'tutorial/answer-from-knowledge',
            'tutorial/rerank'
          ]
        },
        {
          type: 'category',
          label: 'Part 5: Prove it',
          collapsed: false,
          items: ['tutorial/measure', 'tutorial/improve-with-evidence', 'tutorial/judge-the-answers']
        },
        {
          type: 'category',
          label: 'Part 6: Guard it',
          collapsed: false,
          items: ['tutorial/guard-the-input', 'tutorial/guard-the-output', 'tutorial/humans-in-the-loop']
        },
        {
          type: 'category',
          label: 'Part 7: Run it',
          collapsed: false,
          items: [
            'tutorial/the-right-model-for-each-job',
            'tutorial/dont-block',
            'tutorial/see-what-it-did',
            'tutorial/going-live'
          ]
        },
        {
          type: 'category',
          label: 'Part 8: Give it a role',
          collapsed: false,
          items: ['tutorial/a-chatbot', 'tutorial/who-a-turn-is-for', 'tutorial/in-slack-and-by-voice', 'tutorial/tasks', 'tutorial/rehearse-before-release', 'tutorial/skills-and-agents', 'tutorial/workflows']
        },
        {
          type: 'category',
          label: 'Part 9: Grow it',
          collapsed: false,
          items: [
            'tutorial/agents-together',
            'tutorial/confirm-before-acting',
            'tutorial/skills-in-their-own-process',
            'tutorial/a-console',
            'tutorial/many-at-once'
          ]
        },
        {
          type: 'category',
          label: 'Part 10: Govern it',
          collapsed: false,
          items: ['tutorial/one-gateway', 'tutorial/budgets-and-policy', 'tutorial/a-record-of-every-call']
        },
        'tutorial/whats-next'
      ]
    },
    'why',
    {
      type: 'category',
      label: 'Release notes',
      collapsed: false,
      items: [
        'release/whats-new-0.10',
        'release/migration-0.9.8-to-0.10',
        'release/whats-new-0.9.8',
        'release/whats-new-0.9.7',
        'release/migration-0.9-to-0.9.7',
        'release/whats-new-0.9',
        'release/migration-0.8-to-0.9'
      ]
    },
    {
      type: 'category',
      label: 'Core Concepts',
      collapsed: true,
      items: [
        'concepts/models-for-developers',
        'concepts/capabilities-and-providers',
        'concepts/the-fluent-api',
        'concepts/context-and-prompts',
        'concepts/language-into-data',
        'concepts/tools',
        'concepts/chatbots',
        'concepts/agents',
        'concepts/skills',
        'concepts/workflows',
        'concepts/agent-cards',
        'concepts/ag-ui-and-ui-tools',
        'concepts/collections',
        'concepts/retrieval',
        'concepts/modalities',
        'concepts/ai-gateway',
        'concepts/responsibility'
      ]
    },
    {
      type: 'category',
      label: 'Guides',
      collapsed: true,
      items: [
        'guides/testing',
        'guides/local-models',
        'guides/writing-prompts',
        'guides/observability',
        'guides/custom-provider',
        'guides/known-gaps'
      ]
    },
    {
      type: 'category',
      label: 'Reference',
      collapsed: true,
      items: [
        {
          type: 'category',
          label: 'Fluent API',
          collapsed: true,
          link: { type: 'doc', id: 'api/overview' },
          items: [
            'api/chat',
            'api/decisions',
            'api/extract',
            'api/tools',
            'api/inputs-and-files',
            'api/embeddings-and-reranking',
            'api/audio-and-media',
            'api/moderation',
            'api/results-and-streams'
          ]
        },
        'reference/http',
        'reference/errors',
        'reference/validation',
        'reference/metrics',
        'reference/testing-kit',
        'reference/inspect'
      ]
    },
    {
      type: 'category',
      label: 'Configuration Reference',
      collapsed: true,
      items: [
        'configuration/overview',
        'configuration/ais',
        'configuration/prompts',
        'configuration/chatbots',
        'configuration/skills-and-agents',
        'configuration/things',
        'configuration/turns',
        'configuration/gateways',
        'configuration/tracers'
      ]
    }
  ]
};

module.exports = sidebars;
