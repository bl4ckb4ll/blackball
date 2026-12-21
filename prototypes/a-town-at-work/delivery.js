window.ordinaryWorkDelivery = {
  parcel: {
    kind: 'Object',
    status: 'illustrative',
    title: 'A parcel on the step',
    body: 'Someone got this box from a van to a front door. Before the knock, someone had to put it on a route and load it. What can a real delivery station tell us about that work?',
    links: [
      { question: 'What does the driver do before the first stop?', to: 'driver' },
      { question: 'Where might a driver start the route?', to: 'ddm5' },
      { question: 'Which station handled this box?', to: 'parcel-route' }
    ]
  },
  driver: {
    kind: 'Worker',
    status: 'illustrative',
    title: 'The delivery driver',
    body: 'A driver can spend the same shift loading a van, following a route, carrying boxes and looking for a usable place to leave them. The illustration shows one stop. Rowan Logistics describes actual route work in Ypsilanti.',
    links: [
      { question: 'What did Rowan describe drivers doing?', to: 'rowan' },
      { question: 'Which station handled this box?', to: 'parcel-route' }
    ]
  },
  rowan: {
    kind: 'Evidence record',
    status: 'documented',
    title: 'Rowan Logistics at DDM5',
    body: 'In the posting recorded by Blackball on November 26, 2026, Rowan Logistics identifies itself as an Amazon delivery service partner and the separate employer. It says its drivers load and unload their vans, use GPS routes and start and end their shifts at DDM5.',
    sources: [
      { label: 'Rowan Logistics driver posting', url: 'https://jobs.smartrecruiters.com/RowanLogisticsLLC/3743990015598486-delivery-driver-delivery-associate' },
      { label: 'Blackball issue #196', url: 'https://github.com/bl4ckb4ll/blackball/issues/196' }
    ],
    links: [
      { question: 'Where do those shifts begin and end?', to: 'ddm5' },
      { question: 'Who carried the parcel in the scene?', to: 'parcel-route' }
    ]
  },
  ddm5: {
    kind: 'Workplace',
    status: 'documented',
    title: 'DDM5 delivery station',
    body: 'The property developer identifies Amazon DDM5 as a delivery station at 4700 Carpenter Road, with a Ypsilanti address in Pittsfield Township. Rowan’s employer posting puts its delivery routes at that address. The station and the employment link are documented independently of the scene.',
    sources: [
      { label: 'Schafer Development’s DDM5 property record', url: 'https://schafer-dev.com/project/amazon-ddm5-delivery-station/' },
      { label: 'Blackball issue #196', url: 'https://github.com/bl4ckb4ll/blackball/issues/196' }
    ],
    links: [
      { question: 'Who drives routes from here?', to: 'rowan' },
      { question: 'What does facilities work look like in the regional network?', to: 'regional-facilities' },
      { question: 'Can we place this parcel at DDM5?', to: 'parcel-route' }
    ]
  },
  'parcel-route': {
    kind: 'Question',
    status: 'open',
    title: 'Where did this parcel go?',
    body: 'The box in the picture has no tracking history. For a real box, a carrier scan that names a station could place it there. A carrier dispatch or equivalent delivery record would be needed to identify the company that handled the last stop.'
  },
  'regional-facilities': {
    kind: 'Evidence record',
    status: 'documented',
    title: 'Regional facilities work',
    body: 'An Amazon posting reviewed by Blackball lists Romulus as one possible base. It describes a specialist who travels between sites, inspects building systems, coordinates repair vendors and investigates recurring downtime. Any assignment to DDM5 remains unverified.',
    sources: [
      { label: 'Amazon regional facilities posting', url: 'https://www.amazon.jobs/en/jobs/10572324/regional-facilities-specialist' },
      { label: 'Blackball issue #196', url: 'https://github.com/bl4ckb4ll/blackball/issues/196' }
    ],
    links: [
      { question: 'What repair work does a separate Romulus posting describe?', to: 'cbre-romulus' },
      { question: 'Who fixes machines when one breaks?', to: 'repair' }
    ]
  },
  'cbre-romulus': {
    kind: 'Evidence record',
    status: 'documented',
    title: 'CBRE maintenance work in Romulus',
    body: 'CBRE’s Romulus posting describes maintaining automated distribution equipment and tracking spare parts for an unnamed online retailer. A separate Amazon article lists CBRE as an apprenticeship placement partner. Which retailer receives the work in this posting is still open.',
    sources: [
      { label: 'CBRE Romulus maintenance posting', url: 'https://workhands.com/organizations/cbre/openings/mechatronic-apprentice-8408459b-f82c-4e43-a67a-c7ef237c0f37' },
      { label: 'Amazon’s company-level apprenticeship article', url: 'https://www.aboutamazon.com/news/operations/amazon-pays-employees-to-gain-skills-in-robotics' },
      { label: 'Blackball issue #196', url: 'https://github.com/bl4ckb4ll/blackball/issues/196' }
    ],
    links: [
      { question: 'Who is CBRE’s customer at this site?', to: 'cbre-customer' }
    ]
  },
  'cbre-customer': {
    kind: 'Question',
    status: 'open',
    title: 'Who pays for the Romulus maintenance?',
    body: 'The specific site and customer still need confirmation. A public contract, a named joint announcement or a posting that identifies both the client and the worksite could establish the relationship.'
  }
};
