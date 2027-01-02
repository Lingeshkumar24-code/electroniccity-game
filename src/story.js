export const places = [
  {
    name: 'Electronic City Metro',
    x: 11,
    z: 31,
    color: '#f7c83d',
    person: 1,
    sign: 'ELECTRONIC CITY   •   METRO',
  },
  { name: 'Infosys Campus', x: 13, z: -44, color: '#1982cb', person: 1, sign: 'Infosys' },
  { name: 'DMart', x: -45, z: -91, color: '#147845', person: 1, sign: 'D Mart' },
  { name: 'Iron Yard Gym', x: -91, z: -40, color: '#cb5d26', person: 2, sign: 'IRON YARD    /    GYM' },
  { name: 'Neon Club', x: -91, z: 44, color: '#b64cd4', person: 3, sign: 'NEON   •   CLUB' },
  { name: 'Alliance University', x: 52, z: 91, color: '#923c2b', person: 1, sign: 'ALLIANCE  UNIVERSITY' },
]
export const names = ['You', 'Ananya', 'Karthik', 'Nisha']
export const chapters = [
  [
    'Last train',
    'Meet Ananya',
    [
      [1, 'Excuse me! That’s my sketchbook under your shoe. The yellow one.'],
      [0, 'Oh no. I’ve put a footprint right across the metro.'],
      [1, 'I’m drawing the city before the rains set in. Now there’s proof someone actually lives here.'],
      [
        1,
        'I’m sketching the glass pyramid at Infosys tomorrow. Want to come?',
        [
          ['Only if I get to buy you a coffee.', 1, 'Deal. And I’m keeping the footprint.'],
          ['I’ll bring a clean pair of shoes.', 0, 'Good. Meet me by the gate.'],
        ],
      ],
    ],
  ],
  [
    'Through the glass',
    'Find Ananya',
    [
      [1, 'Three Sundays in a row. You must really like this pyramid.'],
      [0, 'I haven’t looked at it once today.'],
      [1, 'I know. You’ve been staring at me through the reflection.'],
      [1, 'Hold still. I’m trying to draw your eyes.'],
      [0, 'Then why have you drawn them closed?'],
      [1, 'Because every time I look up, you get shy.'],
      [
        1,
        'So, is this a date?',
        [
          ['Yes. I was hoping the first one was, too.', 1, 'It was. I kept the coffee receipt.'],
          ['Can I say yes after I stop blushing?', 0, 'Take your time. I’ve got all afternoon.'],
        ],
      ],
    ],
  ],
  [
    'One umbrella',
    'Join Ananya',
    [
      [1, 'Six months together and we still come to DMart for milk and leave with a plant.'],
      [0, 'This one looked lonely. What’s that envelope?'],
      [1, 'The design studio in Kochi offered me the job. They need an answer by Friday.'],
      [
        1,
        'I want it. But I’m scared of what it means for us.',
        [
          [
            'I’m proud of you. Let’s work it out together.',
            1,
            'Thank you. Promise we’ll actually talk about it?',
          ],
          ['What about everything we planned here?', -1, 'I wish you’d asked me about the job first.'],
        ],
      ],
    ],
  ],
  [
    'Missed calls',
    'Talk to Karthik',
    [
      [2, 'You’ve done five sets and checked your phone after every rep. Call her.'],
      [
        0,
        'We’re fighting every night. I missed her exhibition, she missed my birthday. I don’t know how to fix it.',
      ],
      [
        2,
        'Have you told her that, or just me?',
        [
          ['Send her a voice note. Tell her I’m sorry.', 1, 'Good. Now give her a chance to answer.'],
          ['I’ll wait until tonight at Neon.', 0, 'Listen to her this time, macha.'],
        ],
      ],
    ],
  ],
  [
    'The last song',
    'Find Nisha',
    [
      [3, 'Ananya’s outside. She came straight from the station. Do you want me to stay?'],
      [0, 'Thanks, Nisha. I think we need to do this ourselves.'],
      [
        1,
        'I rehearsed this on the train. I love you. But I’m tired of feeling guilty every time I’m happy in Kochi.',
      ],
      [0, 'I waited outside your show. I saw you laughing with them and went home.'],
      [1, 'You were there? I saved you the front seat. I kept looking at that empty chair.'],
      [0, 'I was jealous. I made you pay for it. I’m sorry.'],
      [1, 'I wanted you to walk in. Even if we fought all the way home.'],
      [
        1,
        'I need us to stop. I’m breaking up with you.',
        [
          ['I hear you. I’m sorry we got here.', 1, 'Me too. I’ll always be glad you stepped on that book.'],
          ['I don’t know what to say. I need time.', 0, 'I understand. I’ll give you space.'],
        ],
      ],
    ],
  ],
  [
    'After the rain',
    'See Ananya’s exhibition',
    [
      [1, 'A year later and you still found me in the rain. Welcome to my first solo show.'],
      [0, 'That’s our station. You left my footprint in.'],
      [0, 'I got here an hour early. Front row, just like you wanted.'],
      [1, 'I saw you. That’s why my hands stopped shaking.'],
      [
        1,
        'Of course. It’s where the story starts. How would you like it to end?',
        [
          ['Thank her for the memories and say goodbye.', 0, 'Goodbye. Look after that little plant for me.'],
          ['Ask if she’d like to get a coffee.', 0, ''],
        ],
      ],
    ],
  ],
]
export const greetings = [
  'The next train is in four minutes. Enough time for a chai?',
  'The pyramid looks different every hour. Try coming back at sunset.',
  'You remembered the milk this time, right?',
  'A lap around the block? Last one back buys breakfast.',
  'I’m on the guest list tonight. Fancy joining me?',
  'My exhibition is called Footprints. You already know the first piece.',
]
