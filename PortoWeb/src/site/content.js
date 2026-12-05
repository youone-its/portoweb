import { statSync } from 'node:fs';

// All site copy in one place. Source: the CV (private) + BRIEF.md §9 decisions.
// Rules: plain sentence first, technical detail one click deeper. Keep personal contact data to the email only (BRIEF §9).

export const person = {
  name: 'Yuan Banny Albyan',
  short: 'Y. B. ALBYAN',
  tagline: 'Learn it till I earn it.',
  sub: 'IT student at ITS Surabaya · Abinara-1 robotics team',
  email: 'yuanalbyan7@gmail.com',
  cv: '/cv/yuan-banny-albyan-cv.pdf',
  // Measured from the file at build time so the label can't go stale when the CV is regenerated.
  cvSize: `${Math.round(statSync(new URL('../../public/cv/yuan-banny-albyan-cv.pdf', import.meta.url)).size / 1024)} KB`,
  linkedin: 'https://www.linkedin.com/in/yuan-banny-albyan-670338312/',
  github: 'https://github.com/youone-its',
  photo: '/img/badge', // + .avif/.webp/.jpg, 192 px square, cropped from the owner's portrait (D5)
};

// Project media (DESIGN-v2 §5.4). `image` is the work-order still (src without extension: .avif + .webp);
// null = no media yet, shown as the typographic "NO CAPTURE ON FILE" figure. Files: tools/media.py.

export const stations = [
  { id: 'op-00', code: 'OP 00', name: 'Line start', short: 'START' },
  { id: 'op-10', code: 'OP 10', name: 'About', short: 'ABOUT' },
  { id: 'op-20', code: 'OP 20', name: 'Skills', short: 'SKILLS' },
  { id: 'op-30', code: 'OP 30', name: 'Work orders', short: 'WORK' },
  { id: 'op-40', code: 'OP 40', name: 'Test run', short: 'TEST' },
  { id: 'op-45', code: 'OP 45', name: 'Shop floor', short: 'FLOOR' }, // v2 (DESIGN-v2 §5.1): gallery station
  { id: 'op-50', code: 'OP 50', name: 'Dispatch', short: 'SHIP' },
];

// ---------- v2 Shift Mode (DESIGN-v2 §1.4 / §1.5) ----------
// Unit cards: measured values only (DOF from *.joints.json, H/W as measured on site). No mass (W3).
// Bars are normalised to the largest robot, 10 ticks.
export const units = [
  { n: 1, id: 'fiamv1', name: 'Fiamv1', station: 'op-10', role: 'Runner', line: 'Small, light, first to walk. Our gait test bed.',
    dof: 12, legs: 4, arm: 'None', height: 0.35, width: 0.58, bars: { dof: 5, legs: 7, arm: 0, height: 3, width: 5 } },
  { n: 2, id: 'phynix2', name: 'Phynix2', station: 'op-20', role: 'Utility', line: 'Six legs for stability, one arm for work.',
    dof: 26, legs: 6, arm: '6+GRP', height: 0.49, width: 0.48, bars: { dof: 10, legs: 10, arm: 10, height: 5, width: 4 } },
  { n: 3, id: 'fiammettav2', name: 'FiammettaV2', station: 'op-30', role: 'Heavy handler', line: 'Our biggest: carries the arm at working height.',
    dof: 20, legs: 4, arm: '6+GRP', height: 1.01, width: 1.19, bars: { dof: 8, legs: 7, arm: 10, height: 10, width: 10 } },
];

// Abilities: Phynix2's legs in pairs (2 charges each) + the arm as the ultimate. Labels only (W2):
// there are no key handlers. `rows` are skill numbers (order kept from v1).
export const abilities = [
  { key: 'Q', name: 'Control', part: 'Front legs', rows: [1, 2], icon: 'leg' },
  { key: 'E', name: 'Sense', part: 'Middle legs', rows: [3, 4], icon: 'aperture' },
  { key: 'C', name: 'Ship', part: 'Rear legs', rows: [5, 6], icon: 'box' },
  { key: 'X', name: 'Reach', part: 'Arm and gripper', rows: [7], icon: 'arm', ultimate: true },
];

export const about = {
  paras: [
    'I’m Yuan, an Information Technology student at ITS Surabaya. I build legged robots with Abinara-1, the walking-robot team at ITS Robotics Center, and I now lead that team as General Manager.',
    'Most of my work sits where robots meet software: teaching robots to walk in simulation, making an arm put its hand exactly where it should, and building the web and phone apps around them.',
  ],
  education: 'Institut Teknologi Sepuluh Nopember (ITS), Surabaya · B.Sc. Information Technology · 2024–2028 (expected)',
  spec: [
    ['Abinara-1', 'General Manager since Nov 2026. Programming expert staff since Nov 2025.'],
    ['Focus', 'Legged locomotion, reinforcement learning in simulation, inverse kinematics, full-stack web.'],
    ['At ITS', 'Robotics research, IT department events, a lecturer’s project, community service.'],
  ],
};

export const skillsIntro = 'This robot has six legs and an arm. Each part I fit here is one thing I know how to do.';

// Seven assemblies on Phynix2 = seven skills. `part` is the GLB body that gets fitted.
export const skills = [
  { n: 1, assembly: 'Leg, left front', part: 'lf_coxa_link', plain: 'Robotics and ROS', spec: 'ROS controllers, 4–5 DOF manipulators, RViz and simulation.' },
  { n: 2, assembly: 'Leg, right front', part: 'rf_coxa_link', plain: 'Teaching robots to walk in simulation', spec: 'Reinforcement learning in IsaacLab, PPO, USD and mesh import pipeline.' },
  { n: 3, assembly: 'Leg, left middle', part: 'lc_coxa_link', plain: 'Seeing with cameras', spec: 'Computer vision prototyping, OpenCV hand tracking.' },
  { n: 4, assembly: 'Leg, right middle', part: 'rc_coxa_link', plain: 'Connected devices', spec: 'IoT sensing, device-to-dashboard communication.' },
  { n: 5, assembly: 'Leg, left rear', part: 'coxa_link', plain: 'Websites and web apps', spec: 'Next.js, Node, MySQL, auth, analytics.' },
  { n: 6, assembly: 'Leg, right rear', part: 'rr_coxa_link', plain: 'Phone apps and AR', spec: 'Flutter, Unity AR, geotagged content, offline caching.' },
  { n: 7, assembly: 'Arm and gripper, 6 DOF', part: 'gripper_0', plain: 'Making an arm reach exactly where it should', spec: 'Inverse kinematics for a 6-DOF arm.' },
];

export const projects = [
  {
    slug: 'abinara-1',
    wo: 'WO-01',
    title: 'Abinara-1 legged robots',
    oneLiner: 'Robots that learn to walk in simulation.',
    domain: 'Robotics · Sim · IK',
    role: 'Programming, now General Manager',
    roleShort: 'Prog.',
    years: '2025 – now',
    yearsShort: '’25–',
    team: 'Abinara-1, ITS Robotics Center',
    status: 'Active',
    keyResult: 'Training time per run: 8 h → 5 h',
    lead: 'Teaching four- and six-legged robots to walk, first in a physics simulator, then for real.',
    plain: 'Abinara-1 is the legged-robot team at ITS Robotics Center. We design, build and program robots with four and six legs. My part is mostly software: I train the robots to walk in simulation, and I wrote the maths that lets a robot arm put its hand exactly where it is told. The three robots on the home page are ours, loaded from the same CAD files.',
    problem: 'A walking robot has 12 to 18 motors that must all work together. Tuning that by hand is slow, and every time the mechanical team changes a part, the simulation has to be rebuilt from CAD.',
    built: 'A training setup where a quadruped learns to walk by trial and error in IsaacLab, an automatic pipeline that turns our CAD models into simulation assets, and an inverse-kinematics solver for a 6-DOF arm.',
    results: [
      '60–80 % success on 5 m walk tests, with 95 % performance consistency',
      'Training time per run cut from 8 h to 5 h',
      'Asset setup time cut by 40–60 %, conversion errors halved',
      '6-DOF arm reaches its target with 100 % end-effector accuracy using IK',
    ],
    notes: [
      'Locomotion: reinforcement-learning control for a quadruped, trained in IsaacLab. The gait policy is fine-tuned with PPO.',
      'Asset pipeline: automated USD and mesh import integrated with IsaacLab, so a CAD change reaches the simulator without manual fixing.',
      'Manipulation: inverse kinematics for a 6-DOF arm, the same kind of arm mounted on Phynix2 and FiammettaV2.',
      'Team workflow: multi-agent locomotion setup with three teammates, Git-based workflow, experiments logged on Weights & Biases.',
      'As General Manager (since Nov 2026): I lead mechanics, electronics, programming, PR and sponsorship through research and competitions. I set up a WhatsApp bot for requests and reminders, and a NAS for sharing large STL files.',
    ],
    stack: 'IsaacLab, PPO, USD, inverse kinematics, Git, Weights & Biases',
    image: { src: '/media/abinara-fia3', width: 1280, height: 720 },
    caption: 'Render of FiammettaV2 on rough ground',
    preview: { video: '/media/rl-preview.mp4', poster: '/media/rl-preview-poster.avif', width: 854, height: 480 },
    figures: [
      { kind: 'video', src: '/media/rl.mp4', poster: '/media/rl-poster.avif', width: 1280, height: 720,
        caption: 'Our quadruped learning to walk up stairs and over rough ground in IsaacLab (simulation, 10 s excerpt)' },
      { kind: 'video', src: '/media/pinix.mp4', poster: '/media/pinix-poster.avif', width: 848, height: 478,
        caption: 'Phynix2 navigating a test course in simulation (10 s excerpt)' },
      { kind: 'viewer' },
      { kind: 'image', src: '/media/abinara-fia3', width: 1280, height: 720,
        caption: 'Render of FiammettaV2', alt: 'Render of FiammettaV2: a white quadruped with black legs standing on grey rocky ground.' },
    ],
  },
  {
    slug: 'storavest',
    wo: 'WO-02',
    title: 'STORAVEST',
    oneLiner: 'Catching spoiled grain early.',
    domain: 'AI · IoT · Web',
    role: 'CTO',
    roleShort: 'CTO',
    years: '2026 – now',
    yearsShort: '’26–',
    team: 'Agritech startup, Lumajang',
    status: 'Active',
    keyResult: 'Device, AI model and dashboard, end to end',
    lead: 'Sensors and AI that catch rice, corn and mushrooms going bad before it’s too late.',
    plain: 'STORAVEST is an agritech startup. We put small sensor devices where crops are stored, send their readings to a web dashboard, and use an AI model to warn people early when rice, corn or mushrooms start to spoil.',
    problem: 'By the time spoilage can be seen or smelled, part of the stock is already lost. Checking every storage site by hand doesn’t scale.',
    built: 'As CTO I built all four parts: the AI model that detects spoilage, the IoT device that takes the readings, the web dashboard users check, and the communication that ties them together.',
    results: [
      'Real-time monitoring of stored commodities in a web dashboard',
      'One system covering rice, corn and mushrooms',
    ],
    notes: [
      'Detection: an AI model trained to recognise spoilage from the device readings.',
      'Hardware: an IoT sensing device placed in storage.',
      'Integration: device-to-server communication feeding the dashboard in real time.',
    ],
    stack: 'AI model, IoT device, web dashboard',
    image: { src: '/media/storavest-dashboard', width: 1280, height: 720 },
    caption: 'STORAVEST dashboard: temperature, humidity and CO₂ per barn',
    figures: [
      { kind: 'image', src: '/media/storavest-dashboard', width: 1280, height: 720,
        caption: 'STORAVEST dashboard: temperature, humidity and CO₂ per barn, with a one-hour forecast',
        alt: 'The STORAVEST "Data Historis" dashboard: current temperature, humidity and CO₂ readings above a line chart with a forecast.' },
      { kind: 'image', src: '/media/storavest-landing', width: 1008, height: 731,
        caption: 'STORAVEST landing page', alt: 'The STORAVEST landing page: "Smart Barn STORAVEST" over an aerial photo of green crop terraces.' },
    ],
  },
  {
    slug: 'interaksiku',
    wo: 'WO-03',
    title: 'Interaksiku',
    oneLiner: 'Hand tracking as a mouse for children with disabilities.',
    domain: 'Accessibility · CV',
    role: 'App developer',
    roleShort: 'Dev',
    years: '2025',
    yearsShort: '’25',
    team: 'Team of 3, SLB Galuh Handayani',
    status: 'Completed',
    keyResult: 'Input errors down 30–70 % on test tasks',
    lead: 'A webcam that lets children control a computer with their hands, built for a special-needs school in Surabaya.',
    plain: 'Some children at SLB Galuh Handayani find a mouse hard to use. With two teammates I built a camera system that follows a child’s hand and turns it into a pointer, plus simple games that use it.',
    problem: 'A standard mouse needs fine finger control. For many of the children that made computer activities frustrating, so they joined in less.',
    built: 'A computer-vision hand-tracking prototype that replaces the mouse, a mapping module that works on any table or wall surface, and inclusive Scratch games to play with it.',
    results: [
      'Input errors down 30–70 % on test tasks',
      'Input delay 200 ms lower than the baseline',
      'Used at 3 activity stations, reaching 120+ children',
      '95 % engagement improvement, with positive feedback from teachers',
    ],
    notes: [
      'Tracking: Python and OpenCV hand tracking mapped to pointer input.',
      'Surface-agnostic mapping: the same module was deployed to three activity stations without reconfiguring per venue.',
      'Games: inclusive Scratch games designed around the tracker’s strengths.',
    ],
    stack: 'Python, OpenCV, Scratch',
    image: { src: '/media/interaksiku-poster', width: 478, height: 850 },
    caption: 'Interaksiku: hand tracking on a projected wall',
    figures: [
      { kind: 'video', vertical: true, src: '/media/interaksiku.mp4', poster: '/media/interaksiku-poster.avif', width: 478, height: 850,
        caption: 'A student at SLB Galuh Handayani washes a projected sink with hand gestures: the camera tracks the hand (5 s excerpt)' },
    ],
  },
  {
    slug: 'balikpapan-ar-tour',
    wo: 'WO-04',
    title: 'Balikpapan AR tour',
    oneLiner: 'An AR guide for a public garden.',
    domain: 'AR · Mobile',
    role: 'AR mobile developer',
    roleShort: 'Dev',
    years: '2024 – 2025',
    yearsShort: '’24–’25',
    team: 'ITS × Balikpapan',
    status: 'Completed',
    keyResult: '~500 visitors, 98 % crash-free',
    lead: 'A phone app that guides visitors around a public garden in Balikpapan with augmented reality.',
    plain: 'Visitors point their phone at places in the garden and see information and 3D content appear in the camera view. It keeps working where the mobile signal is weak.',
    problem: 'Parts of the garden have poor reception, and an AR app that downloads everything live would fail exactly where visitors need it.',
    built: 'An AR virtual tour app with geotagged content and offline caching, so content is ready before the signal drops.',
    results: [
      'Used by about 500 visitors during the event',
      '98 % crash-free sessions, 4.7 / 5 user satisfaction',
      'Load reliability in low-signal areas up 70–90 %',
    ],
    notes: [
      'App: Flutter shell with Unity AR.',
      'Content: geotagged points of interest.',
      'Offline: content cached on the device ahead of time.',
    ],
    stack: 'Flutter, Unity AR',
    image: null, // no media yet: typographic "NO CAPTURE ON FILE" figure (DESIGN-v2 §5.4, Decision 4)
    caption: 'No capture on file',
  },
  {
    slug: 'its-robotic-platform',
    wo: 'WO-05',
    title: 'ITS Robotic event platform',
    oneLiner: 'Registration for 1,200+ people across six events.',
    domain: 'Web · Full-stack',
    role: 'Full-stack web developer',
    roleShort: 'Dev',
    years: '2025 – 2026',
    yearsShort: '’25–’26',
    team: 'ITS Robotic (12 research teams)',
    status: 'Completed',
    keyResult: 'New team page: 2 days → under 4 hours',
    lead: 'The registration website behind ITS Robotic’s events, used by more than 1,200 people.',
    plain: 'ITS Robotic runs events for its 12 research teams. I built the website people use to sign up, with pages each team can spin up quickly, and tracking that helps organisers follow up with registrants.',
    problem: 'Every team built its own registration page, which took days, and organisers had no clear picture of who signed up and who actually came.',
    built: 'A reusable registration platform with login and analytics, so a new event page takes hours instead of days.',
    results: [
      '1,200+ registrants across 6 events',
      'Conversion up 35 % after simplifying the forms',
      'New team page in under 4 hours instead of 2 days',
      'Attendance up 15–25 % with targeted email follow-ups',
    ],
    notes: [
      'Stack: Next.js front end, Node back end, MySQL.',
      'Reusable registration pages shared by 12 research teams.',
      'Auth and analytics added to enable targeted follow-ups.',
    ],
    stack: 'Next.js, Node, MySQL',
    image: null,
    caption: 'No capture on file',
  },
  {
    slug: 'wonderful-photostudio',
    wo: 'WO-06',
    title: 'Wonderful Photostudio',
    oneLiner: 'Set up one photo booth, update them all.',
    domain: 'Software · Payments',
    role: 'Freelancer, solo',
    roleShort: 'Solo',
    years: '2026',
    yearsShort: '’26',
    team: 'Solo',
    status: 'Delivered',
    keyResult: 'One PC controls every booth',
    lead: 'One control point for a fleet of photo booths: change it once, and every booth follows.',
    plain: 'Wonderful Photostudio rents photo booths to cafés. Each booth used to be set up separately. I built software that links them, so the owner changes settings on one PC and every booth updates by itself.',
    problem: 'With many booths in many cafés, changing a template or a price meant visiting or reconfiguring each machine.',
    built: 'Sync software with a single point of access, covering templates, the payment gateway and booth settings.',
    results: [
      'All booths configured from one PC',
      'Templates and payment gateway kept in sync automatically',
    ],
    notes: [
      'Single source of configuration pushed to every booth.',
      'Payment gateway integration.',
      'Built and delivered solo in about two months.',
    ],
    stack: 'Booth sync software, payment gateway',
    image: null,
    caption: 'No capture on file',
  },
];

// OP 40 test log: newest first. `spec` holds the CV numbers.
export const testLog = [
  { role: 'General Manager, Abinara-1', when: 'Nov 2026 – now', plain: 'I lead the legged-robot team through research and competitions.', spec: ['Coordinate mechanics, electronics, programming, PR and sponsorship', 'WhatsApp bot for requests, notes and reminders', 'NAS for sharing large STL files beyond Drive/GitHub limits'] },
  { role: 'CTO, STORAVEST', when: 'Jan 2026 – now', plain: 'I build the tech that warns farmers when stored crops start to spoil.', spec: ['AI spoilage model', 'IoT device', 'Web dashboard and the communication between them'] },
  { role: 'Freelancer, Wonderful Photostudio', when: 'Mar – Apr 2026', plain: 'I linked a fleet of photo booths so one PC controls them all.', spec: ['Single point of access', 'Payment gateway and templates synced'] },
  { role: 'Programming expert staff, Abinara-1', when: 'Nov 2025 – now', plain: 'I train robots to walk in simulation and wrote the IK for the arm.', spec: ['60–80 % success on 5 m walk tests', 'PPO training: 8 h → 5 h per run', 'USD import pipeline: setup −40–60 %, errors −50 %', '6-DOF arm, 100 % end-effector accuracy'] },
  { role: 'Data Science expert staff, ARA 7.0', when: 'Oct 2025 – now', plain: 'I help run a data science competition for students.', spec: ['Annual HMIT event at ITS'] },
  { role: 'Full-stack web developer, ITS Robotic', when: 'Feb 2025 – Feb 2026', plain: 'I built the sign-up site for ITS Robotic events.', spec: ['1,200+ registrants across 6 events', 'Conversion +35 %', 'Page spin-up 2 days → <4 h', 'Attendance +15–25 %'] },
  { role: 'Liaison officer, Procommit V15', when: 'Jun – Nov 2025', plain: 'I looked after teams at a high-school robotics competition.', spec: ['Participant recruitment and registration', 'Scoring sheets', 'Pre-competition robot safety and spec checks'] },
  { role: 'App developer, Interaksiku', when: 'Jan – Sep 2025', plain: 'I built hand tracking so children with disabilities can use a computer.', spec: ['Input errors −30–70 %', 'Input delay −200 ms', '120+ children, 3 stations'] },
  { role: 'AR mobile developer, Balikpapan', when: 'Oct 2024 – Oct 2025', plain: 'I built an AR tour app for a public garden.', spec: ['~500 visitors', '98 % crash-free, 4.7 / 5', 'Low-signal reliability +70–90 %'] },
  { role: 'OlimpIT staff, ARA 6.0', when: 'Oct 2024 – Feb 2025', plain: 'I ran the platform and problems for a high-school IT competition.', spec: ['99.5 % uptime during events', 'Problem sets for 100+ participants', '30 % higher clarity score, 100 % on-time release'] },
  { role: 'Webinar speaker', when: '2025', plain: 'I taught an interactive programming webinar.', spec: ['100+ attendees', '92 % rated it helpful', 'Workshop sign-ups +30 %'] },
];

// ---------- v2 media (DESIGN-v2 §5.2 / §5.3; BRIEF §11 V5, §12 W3, §13) ----------
// Crews: role text includes "since ..." only when known (W3: no years for RAHMAt / BRICS_Edu).
export const crews = [
  { name: 'Abinara-1', role: 'General Manager · since Nov 2026', logo: '/media/crew-abinara.webp' },
  { name: 'STORAVEST', role: 'Chief Technology Officer · since Jan 2026', logo: '/media/crew-storavest.webp' },
  { name: 'RAHMAt', role: 'Member', logo: '/media/crew-rahmat.webp' },
  { name: 'BRICS_Edu', role: 'Member', logo: '/media/crew-brics.webp' },
];

// Shop floor gallery: photos come in pairs (one wide 16:9 + one tall 4:5); the wide side alternates.
// All six cleared for public display (BRIEF §13). EXIF stripped by re-encoding (tools/media.py).
export const gallery = [
  { id: 'fia2', frame: 'wide', w: 960, h: 540, caption: 'Big quadruped (before revision)',
    alt: 'Render of an earlier version of our large quadruped: white body, black legs, camera bar on the front.' },
  { id: 'mentorarm', frame: 'tall', w: 640, h: 800, caption: 'Robot build session',
    alt: 'A dark grey teaching arm on the green lab floor, surrounded by tools and cables.' },
  { id: 'hiling', frame: 'tall', w: 576, h: 720, caption: 'Team trip to the beach',
    alt: 'Yuan and friends on a beach, posing under a tree by the sea.' },
  { id: 'gm', frame: 'wide', w: 960, h: 540, caption: 'Abinara-1 general meeting',
    alt: 'The Abinara-1 team posing with the team flag, Yuan among them.' },
  { id: 'firstday', frame: 'wide', w: 960, h: 540, caption: 'My first day with the team',
    alt: 'A large group photo of new Abinara-1 members holding the team flag in a hall.' },
  { id: 'ara', frame: 'tall', w: 563, h: 704, caption: 'National competition committee (ARA 6.0 OlimpIT staff)',
    alt: 'Promotional image of three OlimpIT staff members, including Yuan Banny Albyan, on a stage backdrop.' },
];
