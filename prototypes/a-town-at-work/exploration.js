window.ordinaryWorkExploration = {
  food: {
    kind: 'Object',
    status: 'illustrative',
    title: 'Sweet corn at the stand',
    body: 'Some sweet corn is picked by hand, and some is gathered by a machine. At the stand, it may be hard to see which work went into the ears in front of you.',
    links: [
      { question: 'Who drives the harvester?', to: 'corn-harvester-operator' },
      { question: 'Who decides whether to wait out rain?', to: 'corn-weather' },
      { question: 'Which farm grew these ears?', to: 'corn-origin' },
    ],
  },
  'corn-harvester-operator': {
    kind: 'Worker',
    status: 'illustrative',
    title: 'A harvester operator',
    body: 'On a farm that harvests sweet corn by machine, the operator keeps it lined up with the rows and watches how the ears come through. A change in the field can mean slowing down or stopping to check the machine.',
    links: [
      { question: 'What is the operator watching on the machine?', to: 'corn-harvester' },
      { question: 'Who decides whether to wait out rain?', to: 'corn-weather' },
    ],
  },
  'corn-harvester': {
    kind: 'Object',
    status: 'illustrative',
    title: 'A sweet corn harvester',
    body: 'One design gathers ears from rows and carries them up on a conveyor. The operator can see whether the ears are moving steadily toward the bin.',
    links: [
      { question: 'Who can get a stopped conveyor moving again?', to: 'repair' },
    ],
  },
  'corn-weather': {
    kind: 'Worker',
    status: 'illustrative',
    title: 'The person deciding when to pick',
    body: 'A grower or crew lead may check what the rain has done to the ground before sending people and equipment into the field. Waiting can preserve the soil and still leave a delivery to rearrange and a crew to call.',
    links: [
      { question: 'Which farm would we ask about this batch?', to: 'corn-origin' },
    ],
  },
  'corn-origin': {
    kind: 'Question',
    status: 'open',
    title: 'Which farm supplied the stand?',
    body: 'A grower’s label on the crate or a supplier invoice tied to this batch could give us a farm name. If the invoice lists a distributor, the distributor’s records could take us back another step.',
    links: [],
  },
  repair: {
    kind: 'Worker',
    status: 'illustrative',
    title: 'A farm equipment mechanic',
    body: 'When a harvester stops, the mechanic can ask the operator what changed just before it quit. A noise the operator heard or an uneven flow of ears can help the mechanic decide where to look.',
    links: [
      { question: 'Which part might the mechanic need?', to: 'repair-bearing' },
      { question: 'Who keeps the replacement on hand?', to: 'repair-parts-worker' },
      { question: 'Which machine was the operator using?', to: 'corn-harvester' },
    ],
  },
  'repair-bearing': {
    kind: 'Object',
    status: 'illustrative',
    title: 'A conveyor bearing',
    body: 'A bearing lets a conveyor shaft turn while keeping it in place. If the mechanic finds that a bearing has failed, the machine’s model and the part number can help identify a replacement that fits.',
    links: [
      { question: 'Who checks whether a replacement is in stock?', to: 'repair-parts-worker' },
      { question: 'Who made the replacement?', to: 'repair-part-origin' },
    ],
  },
  'repair-parts-worker': {
    kind: 'Worker',
    status: 'illustrative',
    title: 'The person at the parts counter',
    body: 'A parts worker takes a model or part number, checks the shelf, and calls another supplier if the bin is empty. The mechanic and the crew may be waiting for their answer.',
    links: [
      { question: 'Where does that spare part come from?', to: 'repair-stockroom' },
    ],
  },
  'repair-stockroom': {
    kind: 'Workplace',
    status: 'illustrative',
    title: 'A parts distributor’s stockroom',
    body: 'A worker receives boxes, labels the bins, and pulls the right part when a shop calls. The part can pass through this room on its way from a maker to the repair bench.',
    links: [
      { question: 'Can we find out who made it?', to: 'repair-part-origin' },
    ],
  },
  'repair-part-origin': {
    kind: 'Question',
    status: 'open',
    title: 'Who made this bearing?',
    body: 'The bearing’s markings and its box might identify a brand or part number. A maker’s record tied to that number or lot would help locate the factory and the people who made it.',
    links: [],
  },
  paper: {
    kind: 'Object',
    status: 'illustrative',
    title: 'A roll of toilet paper',
    body: 'Before a roll reached the shelf, somebody handled tissue on a much larger roll. Other workers turned it into rolls that fit in a hand and packed them for shipping.',
    links: [
      { question: 'Who turns a big roll into these small ones?', to: 'paper-line-worker' },
      { question: 'Where was this roll made?', to: 'paper-origin' },
    ],
  },
  'paper-line-worker': {
    kind: 'Worker',
    status: 'illustrative',
    title: 'A tissue converting line operator',
    body: 'An operator watches the paper feed through the line as it is perforated and wound. A tear can interrupt the run. Someone has to clear it, feed the paper again, and check the rolls that come out.',
    links: [
      { question: 'What feeds the converting line?', to: 'paper-parent-roll' },
      { question: 'Who packs the rolls for shipping?', to: 'paper-packing-worker' },
    ],
  },
  'paper-parent-roll': {
    kind: 'Object',
    status: 'illustrative',
    title: 'A parent roll of tissue',
    body: 'A tissue machine makes a continuous sheet and winds it into a parent roll. That roll may move to a converting line elsewhere in the same complex or at a different plant.',
    links: [
      { question: 'How could we identify the mill?', to: 'paper-origin' },
    ],
  },
  'paper-packing-worker': {
    kind: 'Worker',
    status: 'illustrative',
    title: 'A packing line worker',
    body: 'A worker keeps packaging on the line and checks that packs are sealed and marked. The marking can become a clue to where and when a pack was made.',
    links: [
      { question: 'What could the package tell us?', to: 'paper-origin' },
    ],
  },
  'paper-origin': {
    kind: 'Question',
    status: 'open',
    title: 'Which plant made this pack?',
    body: 'A lot code on the wrapper and a manufacturer’s record for that code could identify the converting plant. If the incoming tissue came from another site, a production record could point back to its mill.',
    links: [],
  },
};
