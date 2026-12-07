/* ==========================================================================
   SOBEK - content.js
   --------------------------------------------------------------------------
   THIS IS THE ONE FILE TO EDIT. Everything the site says about the team,
   the vehicle, the competitions, the sponsors and the media slots is here.
   The HTML pages hold structure and headings; the words and numbers come
   from this file.

   Anything still unknown is written as a bracketed placeholder, e.g.
   "[ADD: team email]". Search this file for "[ADD:" to find every one of
   them. Placeholders render in amber on the site so they are impossible to
   miss, and they disappear the moment you replace the text.

   Full placeholder list (also in README.md):
     1. contact.email / contact.links[].value      - email, social handles
     2. competitions[].specs                       - Ranger + RoboBoat details,
                                                     season results and dates
     3. vehicle.specGroups "Software & control"    - software stack, control modes
     4. sponsors.tiers[].fee                       - contribution levels
     5. sponsors.note                              - confirm tier benefits
     6. gallery.items[].src                        - your photos and videos
     7. testing.checkpoints[].date                 - test dates and results
     8. testing.results[]                          - measured test numbers
     9. meta.ogImage                               - social preview image
    10. team.leadership[].portrait                 - team portraits
   ========================================================================== */

window.SOBEK = {
  /* ---------------------------------------------------------------- meta */
  meta: {
    team: 'SOBEK',
    tagline: 'Underwater robotics engineering team',
    // Shown in the footer and on the spec sheet.
    affiliation: 'Department of Marine and Offshore Engineering, College of Engineering and Technology, Arab Academy for Science, Technology and Maritime Transport (AASTMT)',
    // 1200x630 social preview image (absolute, so link previews resolve).
    ogImage: 'https://adhamkharboush3-star.github.io/sobek-rov/assets/img/og-image.png',
    // Public site URL.
    siteUrl: 'https://adhamkharboush3-star.github.io/sobek-rov'
  },

  /* ------------------------------------------------------------- contact */
  // No forms anywhere on this site - these links are the contact route.
  contact: {
    email: '[ADD: team email]',
    // Leave href empty and the item renders as a plain placeholder chip.
    links: [
      { label: 'Email', value: '[ADD: team email]', href: '' },
      { label: 'Instagram', value: '[ADD: Instagram handle]', href: '' },
      { label: 'LinkedIn', value: '[ADD: LinkedIn page]', href: '' },
      { label: 'YouTube', value: '[ADD: YouTube channel]', href: '' },
      { label: 'GitHub', value: '[ADD: GitHub organisation]', href: '' }
    ]
  },

  /* ---------------------------------------------------------------- home */
  hero: {
    eyebrow: 'MATE ROV Explorer class',
    title: 'Built to work',
    titleAccent: '30 m',
    titleEnd: 'down.',
    lead: 'SOBEK ROV is a surface-powered, six-thruster Explorer-class vehicle. A precision-machined Ertalon frame, a dual-flange pressure housing behind an acrylic dome, and a Pixhawk + Raspberry Pi control stack that keeps a pilot in command.',
    meta: ['Surface-supplied power', '6 × ApisQueen U2', '30 m tested depth']
  },

  stats: [
    { value: '30', unit: 'm', label: 'Max operating / tested depth' },
    { value: '40 × 26 × 21', unit: 'cm', label: 'Length x width x height' },
    { value: '7.5', unit: 'kg', label: 'Total mass, 7,500 g' },
    { value: '6', unit: '×', label: 'ApisQueen U2 thrusters' }
  ],

  /* ------------------------------------------------------------- vehicle */
  vehicle: {
    name: 'SOBEK ROV',
    klass: 'MATE ROV Explorer class',
    summary: 'A surface-powered inspection and intervention ROV built for the MATE ROV Explorer missions: six thrusters for full 6-axis control, a sealed Ertalon pressure housing with a clear acrylic dome, and a payload of one gripper, two cameras and two lights.',

    // Rendered as spec tables on engineering.html and on the spec sheet.
    specGroups: [
      {
        title: 'Dimensions and performance',
        rows: [
          ['Length', '40 cm'],
          ['Width', '26 cm'],
          ['Height', '21 cm'],
          ['Total mass', '7.5 kg (7,500 g)'],
          ['Max operating / tested depth', '30 m'],
          ['Propulsion', '6 × ApisQueen U2 brushless thrusters'],
          ['Power', 'Surface-supplied through the tether'],
          ['Control', 'Pixhawk controller + Raspberry Pi companion computer']
        ]
      },
      {
        title: 'Structure and fabrication',
        rows: [
          ['Frame', 'Precision-machined Ertalon (nylon) structural frame'],
          ['Frame joints', 'Heavy-duty steel angle brackets'],
          ['Pressure housing', 'Custom cylindrical Ertalon enclosure'],
          ['Viewport', 'Front clear acrylic dome'],
          ['Flange architecture', 'Dual-flange, front and rear'],
          ['Flange diameter', '14 cm inner / 18 cm outer'],
          ['Sealing', 'Custom silicone gaskets'],
          ['Fastening', '16 × M4 stainless bolts across the two flanges'],
          ['Frame mounting', 'Custom C-clip style structural holders']
        ]
      },
      {
        title: 'Payload and sensors',
        rows: [
          ['Manipulator', '1 × mechanical gripper'],
          ['Cameras', '2 × HD cameras'],
          ['Lighting', '2 × high-lumen underwater LED lights'],
          ['Depth', 'Depth / pressure sensor'],
          ['Heading', 'Digital compass (IMU / magnetometer)']
        ]
      },
      {
        title: 'Software and control',
        rows: [
          ['Flight controller', 'Pixhawk'],
          ['Companion computer', 'Raspberry Pi - vision processing and telemetry'],
          ['Link', 'Tether, surface-supplied power and data'],
          ['Software stack', '[ADD: flight firmware, control modes, topside software]'],
          ['Pilot interface', '[ADD: topside application and telemetry readout]']
        ]
      }
    ],

    /* Subsystems drive the engineering page hotspots and the deep-dive list.
       anchor = position on the model in normalised model space:
         x -1 left .. +1 right, y -1 bottom .. +1 top, z -1 rear .. +1 front (dome).
       Nudge these if you replace the model with a different vehicle. */
    subsystems: [
      {
        id: 'frame',
        name: 'Frame and structure',
        short: 'Frame',
        anchor: [0.0, 0.72, -0.12],
        body: 'The structural frame is precision-machined from Ertalon (nylon) and bolted together with heavy-duty steel angle brackets. Nylon gives the stiffness the thruster arms need without the corrosion problem of an aluminium frame in chlorinated or salt water.',
        specs: ['Ertalon (nylon) structural members', 'Heavy-duty steel angle brackets', 'Custom C-clip holders for the pressure housing']
      },
      {
        id: 'housing',
        name: 'Pressure housing and dome',
        short: 'Housing',
        anchor: [0.0, 0.06, 0.66],
        body: 'A custom cylindrical Ertalon enclosure carries the electronics. The front clear acrylic dome gives the cameras a wide, undistorted view forward. The tube is closed by two flanges - 14 cm inner and 18 cm outer diameter - with custom silicone gaskets compressed by 16 M4 stainless bolts.',
        specs: ['Cylindrical Ertalon housing', 'Front clear acrylic dome', 'Dual flange, 14 cm ID / 18 cm OD', 'Silicone gaskets, 16 × M4 stainless bolts']
      },
      {
        id: 'propulsion',
        name: 'Propulsion',
        short: 'Thrusters',
        anchor: [0.66, 0.04, 0.34],
        body: 'Six ApisQueen U2 brushless underwater thrusters are arranged for multi-axis control: horizontal thrusters for surge and yaw, vertical thrusters for heave and pitch, which is what lets the pilot hold station while the gripper works.',
        specs: ['6 × ApisQueen U2 brushless thrusters', 'Multi-axis layout for station-keeping', 'Driven from the onboard controller over the tether link']
      },
      {
        id: 'payload',
        name: 'Payload and sensors',
        short: 'Payload',
        anchor: [0.0, -0.42, 0.5],
        body: 'The working end of the vehicle: one mechanical gripper for manipulation tasks, two HD cameras and two high-lumen LED lights for the pilot, plus a depth/pressure sensor and a digital compass (IMU/magnetometer) for navigation feedback.',
        specs: ['1 × mechanical gripper', '2 × HD cameras', '2 × high-lumen LED lights', 'Depth / pressure sensor', 'Digital compass (IMU / magnetometer)']
      },
      {
        id: 'power',
        name: 'Power and tether',
        short: 'Tether',
        anchor: [0.0, 0.16, -0.72],
        body: 'Power comes down the tether from the surface, so the vehicle does not carry battery mass and the pilot never loses thrust to a flat pack. The tether also carries the data link between the surface station and the onboard controller.',
        specs: ['Surface-supplied power via tether', 'Data link to the surface station', 'Tether termination and strain relief [ADD: connector type]']
      },
      {
        id: 'control',
        name: 'Control and software',
        short: 'Control',
        anchor: [0.2, 0.52, 0.24],
        body: 'A Pixhawk runs the vehicle controller while a Raspberry Pi companion computer handles vision processing and telemetry. That split keeps flight-critical stabilisation separate from the heavier work of cameras and data.',
        specs: ['Pixhawk flight / ROV controller', 'Raspberry Pi companion computer', 'Vision processing and telemetry on the companion', '[ADD: firmware and topside software]']
      }
    ]
  },

  /* -------------------------------------------------------- competitions */
  competitions: [
    {
      id: 'explorer',
      name: 'MATE ROV Explorer',
      featured: true,
      tag: 'Flagship',
      summary: 'The Explorer class is the top level of the MATE ROV competition, and the reason this vehicle exists. Missions are multi-part, run against the clock, and ask for real manipulation, navigation and sensor work from one vehicle. SOBEK ROV is our Explorer entry.',
      specs: [
        ['Vehicle', 'SOBEK ROV'],
        ['Class', 'MATE ROV Explorer'],
        ['Tested depth', '30 m'],
        ['Season', '[ADD: season and result]']
      ]
    },
    {
      id: 'ranger',
      name: 'MATE ROV Ranger',
      featured: false,
      tag: 'Development class',
      summary: 'Ranger sits below Explorer in the MATE ROV ladder. The missions reward clean design, reliable sealing and precise piloting, which makes it the right place to develop new team members and prove hardware before it moves up to the flagship.',
      specs: [
        ['Vehicle', '[ADD: Ranger vehicle name]'],
        ['Class', 'MATE ROV Ranger'],
        ['Tested depth', '[ADD: tested depth]'],
        ['Season', '[ADD: season and result]']
      ]
    },
    {
      id: 'roboboat',
      name: 'RoboBoat',
      featured: false,
      tag: 'Autonomy',
      summary: 'RoboBoat is an autonomous surface vehicle competition: the boat has to complete its tasks with no pilot on the controls. It pulls the team into perception, path planning and control work that feeds straight back into the ROV software.',
      specs: [
        ['Vehicle', '[ADD: RoboBoat hull]'],
        ['Class', 'Autonomous surface vessel'],
        ['Autonomy stack', '[ADD: perception and control stack]'],
        ['Season', '[ADD: season and result]']
      ]
    }
  ],

  /* -------------------------------------------------- comparison table */
  /* Only the Explorer column is real. Fill the rest in as the data lands. */
  comparison: {
    intro: 'One table, three competitions. The Explorer column is the current flagship vehicle; Ranger and RoboBoat are filled in as the team confirms them.',
    columns: ['MATE ROV Explorer', 'MATE ROV Ranger', 'RoboBoat'],
    rows: [
      { label: 'Class / role', values: ['Explorer class, flagship intervention ROV', '[ADD: Ranger class role]', '[ADD: autonomous surface vessel role]'] },
      { label: 'Length', values: ['40 cm', '[ADD: length]', '[ADD: length]'] },
      { label: 'Width', values: ['26 cm', '[ADD: width]', '[ADD: width]'] },
      { label: 'Height', values: ['21 cm', '[ADD: height]', '[ADD: height]'] },
      { label: 'Weight', values: ['7.5 kg (7,500 g)', '[ADD: weight]', '[ADD: weight]'] },
      { label: 'Thrusters', values: ['6 \u00d7 ApisQueen U2 brushless', '[ADD: thruster count and model]', '[ADD: propulsion]'] },
      { label: 'Max depth', values: ['30 m tested', '[ADD: tested depth]', 'Surface vessel, no depth rating'] },
      { label: 'Payload / sensors', values: ['1 mechanical gripper, 2 HD cameras, 2 high-lumen LED lights, depth / pressure sensor, digital compass (IMU / magnetometer)', '[ADD: payload and sensors]', '[ADD: sensors and autonomy hardware]'] },
      { label: 'Control and power', values: ['Surface-supplied power over the tether; Pixhawk controller + Raspberry Pi companion', '[ADD: control and power]', '[ADD: control and power]'] },
      { label: 'Competition focus', values: ['Multi-part mission tasks: manipulation, navigation, sensor work', '[ADD: competition focus]', 'Autonomous navigation and task completion with no pilot'] }
    ]
  },

  /* --------------------------------------------------------------- team */
  team: {
    leadership: [
      { name: 'Eng. Mohamed El-Nagouly', role: 'Team Leader', division: 'Team leadership', lead: true },
      { name: 'Eng. Mohamed Magdy', role: 'Co-Leader', division: 'Team leadership', lead: true },
      { name: 'Eng. Adham Kharboush', role: 'Mechanical Lead', division: 'Mechanical division' },
      { name: 'Eng. Ahmed Gaafar', role: 'Electrical Lead', division: 'Electrical division' },
      { name: 'Eng. Adam Gaafar', role: 'Software Lead', division: 'Software division' },
      { name: 'Eng. Adham (Demo)', role: 'Technical Lead', division: 'Technical division' },
      { name: 'Eng. Mohamed Yasser', role: 'Non-Technical & Media Lead', division: 'Non-technical and media' }
    ],
    // [ADD: team portraits - drop files in assets/img/team/ and set portrait]
    portraitNote: '[ADD: team portraits]',

    academic: {
      org: 'Arab Academy for Science, Technology and Maritime Transport (AASTMT)',
      college: 'College of Engineering and Technology',
      department: 'Department of Marine and Offshore Engineering',
      role: 'Primary academic sponsor'
    },
    supervision: [
      { name: 'Prof. Dr. Ahmed Samir', role: 'Academic supervision' },
      { name: 'Eng. Miral Michel', role: 'Teaching assistant' }
    ]
  },

  /* ------------------------------------------------------------ sponsors */
  sponsors: {
    intro: 'Sponsorship pays for the hardware that turns a design on a screen into a vehicle that survives a pool. Every contribution is spent on parts, machining and getting the team to the competition.',
    note: 'Tier benefits below are the team\'s starting position - [ADD: confirm the final tier structure and benefits with the team].',
    funds: [
      'Thrusters and drive electronics',
      'Machining of the Ertalon structure and flanges',
      'Pressure housing, dome and seal materials',
      'Cameras, lights and sensors',
      'Competition travel, shipping and registration',
      'Spares and pool-test consumables'
    ],
    tiers: [
      {
        name: 'Component Partner',
        kicker: 'In-kind support',
        fee: '[ADD: contribution level]',
        focus: 'Components, materials or machining time for a specific part of the vehicle.',
        benefits: [
          'Logo on the vehicle hull',
          'Logo and link on this site',
          'Credit in the technical report'
        ]
      },
      {
        name: 'Systems Partner',
        kicker: 'Named subsystem',
        fee: '[ADD: contribution level]',
        focus: 'Cash support tied to one subsystem: propulsion, housing or the control stack.',
        benefits: [
          'Logo on the vehicle hull and the tether reel',
          'Logo and link on this site and the spec sheet',
          'Named credit for the subsystem you support',
          'Season debrief with the engineering leads'
        ],
        featured: true
      },
      {
        name: 'Programme Partner',
        kicker: 'Season level',
        fee: '[ADD: contribution level]',
        focus: 'Season-level support across the vehicle, the team and competition travel.',
        benefits: [
          'Primary logo placement on the vehicle and this site',
          'Logo on team kit and competition materials',
          'Technical briefing and demonstration session',
          'Season debrief with the leadership team'
        ]
      }
    ]
  },

  /* ------------------------------------------------------------- testing */
  testing: {
    lead: 'Sealing is the one thing an ROV cannot get wrong. The housing went into the pressure test already proven on paper and came out of the water dry on the first attempt - no leaks, no re-machining, no second gasket.',
    checkpoints: [
      {
        title: 'Hydrostatic pressure test',
        date: '[ADD: test date]',
        result: 'Zero leaks on the first attempt.',
        body: 'The sealed housing was taken to pressure with the dome and both flanges fitted. The gasket compression set by the 16 M4 bolts held, and the enclosure came back dry.'
      },
      {
        title: 'Trim and buoyancy validation',
        date: '[ADD: test date]',
        result: 'Trim validated on the first attempt.',
        body: 'Ballast and buoyancy were set so the vehicle sits level and slightly positive, which is what the pilot needs for stable station-keeping over a task.'
      },
      {
        title: 'Pool trials',
        date: '[ADD: test date]',
        result: '[ADD: measured result]',
        body: 'Piloting, thruster mixing and gripper work were exercised in the pool against mission-style tasks.'
      },
      {
        title: 'Wave lab and open water',
        date: '[ADD: test date]',
        result: '[ADD: measured result]',
        body: 'Behaviour in moving water and the tether handling under load.'
      }
    ],
    results: [
      { label: 'Pressure test outcome', value: 'Zero leaks, first attempt' },
      { label: 'Trim validation', value: 'Passed, first attempt' },
      { label: 'Tested depth', value: '30 m' },
      { label: 'Leak incidents in test', value: '[ADD: number]' }
    ],
    challenges: [
      {
        title: 'Sourcing specialist boards in Egypt',
        body: 'The control and driver electronics the vehicle needs are not stocked locally. Importing them means lead times, customs and the real risk of a part arriving after the build window closes. The team works around it by ordering early, keeping spares of the critical boards, and designing the electronics bay so a substitute board can be swapped without re-machining.'
      },
      {
        title: 'Budget optimisation',
        body: 'Every part has to earn its place. Where a commercial assembly was out of reach, the team machined the equivalent in-house: the Ertalon frame, the flanges and the C-clip housing holders are all shop-made rather than bought, which keeps cost down and keeps the geometry under the team\'s control.'
      },
      {
        title: 'Sealing a dual-flange housing',
        body: 'Two flanges mean two sealing faces and one shared bolt pattern. Getting the gasket compression even across both faces is what produced a dry housing on the first test instead of a slow drip found in the pool.'
      }
    ]
  },

  /* ------------------------------------------------------------- gallery */
  gallery: {
    categories: [
      { id: 'all', label: 'All' },
      { id: 'cad', label: '3D CAD & Assembly' },
      { id: 'build', label: 'Waterproofing & Electronics' },
      { id: 'tests', label: 'Pool & Wave Lab Tests' }
    ],
    // kind: 'photo' or 'video'. src: leave empty for a placeholder slot.
    // Drop files in assets/img/gallery/ and set src: 'assets/img/gallery/file.jpg'
    items: [
      { title: 'Full vehicle assembly', cat: 'cad', kind: 'photo', src: '', note: 'CAD render of the complete ROV' },
      { title: 'Frame and thruster layout', cat: 'cad', kind: 'photo', src: '', note: 'Ertalon frame with the six thruster positions' },
      { title: 'Pressure housing section', cat: 'cad', kind: 'photo', src: '', note: 'Dual-flange housing and dome' },
      { title: 'Exploded assembly view', cat: 'cad', kind: 'photo', src: '', note: 'Assembly order for the housing and holders' },
      { title: 'Housing sealing', cat: 'build', kind: 'photo', src: '', note: 'Gaskets and the 16 M4 bolts' },
      { title: 'Electronics bay', cat: 'build', kind: 'photo', src: '', note: 'Pixhawk and Raspberry Pi stack' },
      { title: 'Tether termination', cat: 'build', kind: 'photo', src: '', note: 'Strain relief and connector' },
      { title: 'Bench power-up', cat: 'build', kind: 'video', src: '', note: 'First power-on of the control stack' },
      { title: 'Hydrostatic pressure test', cat: 'tests', kind: 'photo', src: '', note: 'Housing under pressure' },
      { title: 'Pool trial run', cat: 'tests', kind: 'video', src: '', note: 'Piloting through a mission task' },
      { title: 'Trim check', cat: 'tests', kind: 'photo', src: '', note: 'Ballast and trim in the pool' },
      { title: 'Wave lab session', cat: 'tests', kind: 'video', src: '', note: 'Vehicle behaviour in moving water' }
    ]
  },

  /* --------------------------------------------------------------- model */
  model: {
    // Primary model. Replace this file to change what the viewer shows.
    stl: 'assets/models/sobek-rov.stl',
    // Optional faster-loading copy of the same mesh, used only if preferGlb is true.
    glb: 'assets/models/sobek-rov.glb',
    preferGlb: false,
    // Base64 copies used when the site is opened straight from disk (file://),
    // where browsers block reading local files directly.
    // Regenerate after replacing the STL: python3 tools/embed-model.py assets/models/sobek-rov.stl
    embeddedStl: 'assets/models/sobek-rov.stl.js',
    embeddedGlb: 'assets/models/sobek-rov.glb.js'
  }
};
