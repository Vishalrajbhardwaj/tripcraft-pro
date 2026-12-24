export function getDefaultOrchhaTrip() {
  return {
    id: 'trip-orchha-2026',
    title: '4 Friends. One Riverside Escape.',
    kicker: 'ORCHHA • NEW YEAR GETAWAY • 31 DEC 2026 – 03 JAN 2027',
    route: 'Delhi (NZM) → Jhansi (VGLJ) → Orchha → Delhi',
    meta: 'Sleeper train • 4 adults • 2 nights stay (31 Dec & 1 Jan booking nights; early check-in + late luggage plan)',
    countdownIso: '2026-12-31T20:00',
    travelers: 4,
    theme: 'theme-aurora',
    coverImg: '',
    lockEnabled: true,
    passcode: 'ORCHHA27',
    adminPin: '9999',
    firebaseDbUrl: '',
    upiId: '',
    highlights: [
      { label: 'Outbound', sub: 'Thu, 31 Dec 2026', main: '20:00 NZM' },
      { label: 'Arrive Jhansi', sub: 'Fri, 1 Jan 2027', main: '01:20 VGLJ' },
      { label: 'Return', sub: 'Sat, 2 Jan 2027', main: '22:43 VGLJ' },
      { label: 'Delhi Arrival', sub: 'Sun, 3 Jan 2027', main: '04:10 NZM' }
    ],
    routeStops: [
      { title: 'Delhi (NZM)', sub: '31 Dec • 20:00', badge: 'Train 12448', mapQuery: 'Hazrat Nizamuddin Railway Station Delhi', note: 'Board 12448 Uttar Pradesh Sampark Kranti Express (SL) from Hazrat Nizamuddin at 20:00. Reach by 19:15.' },
      { title: 'Jhansi (VGLJ)', sub: '1 Jan • 01:20', badge: 'Cab ~17-18 km', mapQuery: 'Virangana Lakshmibai Jhansi Junction', note: 'Arrive VGLJ at 01:20 AM. Take pre-booked cab to Orchha (~30–40 min).' },
      { title: 'Orchha', sub: '1–2 Jan (2N)', badge: 'Riverside Stay', mapQuery: 'Orchha Fort Complex Madhya Pradesh', note: 'Orchha Fort, Ram Raja Mandir, Kanchan Ghat sunset, bonfire & Betwa riverside walk.' },
      { title: 'Delhi (NZM)', sub: '3 Jan • 04:10', badge: 'Train 22181', mapQuery: 'Hazrat Nizamuddin Railway Station Delhi', note: 'Board 22181 Jabalpur–NZM Superfast at 22:43 on 2 Jan, arriving NZM at 04:10 on 3 Jan.' }
    ],
    transports: [
      { tag: 'GOING • 31 Dec 2026', name: '12448 – Uttar Pradesh Sampark Kranti Express', from: 'Hazrat Nizamuddin (NZM)', dep: '20:00 • Thu, 31 Dec', to: 'Virangana Lakshmibai Jhansi (VGLJ)', arr: '01:20 • Fri, 1 Jan', cls: 'Sleeper (SL) • 4 adults' },
      { tag: 'RETURN • 2 Jan 2027', name: '22181 – Jabalpur–Hazrat Nizamuddin Superfast Express', from: 'Virangana Lakshmibai Jhansi (VGLJ)', dep: '22:43 • Sat, 2 Jan', to: 'Hazrat Nizamuddin (NZM)', arr: '04:10 • Sun, 3 Jan', cls: 'Sleeper (SL) • 4 adults' }
    ],
    friends: [
      { name: 'You', role: 'Admin', status: 'Confirmed', upi: '' },
      { name: 'Aarav', role: 'Member', status: 'Confirmed', upi: '' },
      { name: 'Rohan', role: 'Member', status: 'Pending', upi: '' },
      { name: 'Kabir', role: 'Member', status: 'Maybe', upi: '' }
    ],
    meetupPins: [
      { id: 'pin1', member: 'You', location: 'Hazrat Nizamuddin Gate 1', status: 'Meetup Point Set', time: '19:15 (31 Dec)', mapQuery: 'Hazrat Nizamuddin Railway Station Delhi' }
    ],
    expenses: [
      { id: 'exp1', title: 'Sleeper Train Tickets (Both Ways)', paidBy: 'You', amount: 3400, category: 'Transport', date: '31 Dec' },
      { id: 'exp2', title: 'Orchha Cottage Advance Booking', paidBy: 'Aarav', amount: 6000, category: 'Stay', date: '31 Dec' }
    ],
    settledKeys: [],
    polls: [
      {
        id: 'poll1',
        question: 'Orchha stay preference for New Year night?',
        createdBy: 'You',
        options: [
          { id: 'o1', text: 'Betwa Riverside Cottage (Bonfire)', votes: ['You', 'Aarav'] },
          { id: 'o2', text: 'Heritage Hotel near Ram Raja Mandir', votes: ['Kabir'] },
          { id: 'o3', text: 'Budget Homestay near Fort', votes: [] }
        ]
      }
    ],
    memories: [
      {
        id: 'mem1',
        title: 'Orchha Fort & Jahangir Mahal Plan',
        caption: 'Golden hour shoot at Kanchan Ghat & Chhatris — add your trip clicks here!',
        by: 'You',
        imageUrl: ''
      }
    ],
    vaultDocs: [
      { id: 'v1', title: 'Train 12448 Outbound PNR', type: 'Train Ticket', refCode: 'Update PNR after IRCTC booking', note: 'NZM 20:00 → VGLJ 01:20 (SL)', fileData: '', fileName: '' },
      { id: 'v2', title: 'Hotel Check-in Voucher (31 Dec Night)', type: 'Hotel Voucher', refCode: 'Early 2:15 AM check-in confirmed', note: 'Includes late luggage storage till 7 PM on 2 Jan', fileData: '', fileName: '' }
    ],
    weatherSummary: 'Late Dec / Early Jan in Orchha: Cool winter mornings (8°C–12°C), pleasant sunny afternoons (20°C–23°C), chilly Betwa riverside evenings.',
    packingList: [
      { id: 'pk1', text: 'Warm jacket / hoodie for night train & Betwa bonfire', category: 'Clothing', done: false },
      { id: 'pk2', text: 'Comfortable walking shoes for Orchha Fort & Chhatris', category: 'Footwear', done: false },
      { id: 'pk3', text: 'Original Govt. ID (Aadhaar/DL) for train & hotel check-in', category: 'Documents', done: false },
      { id: 'pk4', text: 'Power bank (20,000 mAh) + charging cables', category: 'Tech', done: false },
      { id: 'pk5', text: 'Cash ₹2,000–3,000 for local autos, prasad & small cafes', category: 'Essentials', done: false }
    ],
    emergencyContacts: [
      { id: 'em1', label: 'National Emergency (Police/Medical)', phone: '112', note: '24x7 Pan-India' },
      { id: 'em2', label: 'Indian Railways Helpline (RailMadad)', phone: '139', note: 'Train delay / coach assistance' },
      { id: 'em3', label: 'MP Tourism Helpline', phone: '18002337777', note: 'Tourist support' },
      { id: 'em4', label: 'Group Admin / Hotel Desk', phone: '', note: 'Admin can update number in SOS tab' }
    ],
    chat: [
      { id: 'm1', sender: 'You', role: 'Admin', text: 'Welcome to Orchha New Year Trip Pro! Confirm your RSVP, vote in the stay poll, and track expenses here.', time: '10:00 AM' }
    ],
    days: [
      {
        title: 'Day 1 – Friday, 1 January 2027',
        dateIso: '2027-01-01',
        items: [
          { time: '01:20–02:15', text: 'Arrive VGLJ. Pre-booked cab to Orchha (~17–18 km; allow 30–40 min).', mapQuery: 'Orchha Madhya Pradesh', done: false },
          { time: '02:15–09:00', text: 'Hotel early check-in and rest (reserve room from 31 Dec night).', mapQuery: 'Orchha Resort Madhya Pradesh', done: false },
          { time: '09:00–11:30', text: 'Orchha Fort Complex: Jahangir Mahal, Raja Mahal and courtyards.', mapQuery: 'Orchha Fort Complex', done: false },
          { time: '11:30–12:45', text: 'Ram Raja Mandir darshan (verify winter morning darshan locally).', mapQuery: 'Shri Ram Raja Mandir Orchha', done: false },
          { time: '12:45–14:00', text: 'Lunch at a local cafe / RamRaja Cafe; relaxed break.', mapQuery: 'RamRaja Cafe Orchha', done: false },
          { time: '14:00–15:30', text: 'Chaturbhuj Temple and nearby heritage lanes.', mapQuery: 'Chaturbhuj Temple Orchha', done: false },
          { time: '17:00–18:15', text: 'Kanchan Ghat and Chhatris for golden-hour photographs.', mapQuery: 'Kanchan Ghat Orchha', done: false },
          { time: '20:00–22:30', text: 'Dinner and riverside bonfire at the stay.', mapQuery: 'Betwa River Orchha', done: false }
        ]
      },
      {
        title: 'Day 2 – Saturday, 2 January 2027',
        dateIso: '2027-01-02',
        items: [
          { time: '08:00–09:00', text: 'Breakfast & checkout prep. Store luggage at hotel desk.', mapQuery: 'Orchha Madhya Pradesh', done: false },
          { time: '09:00–11:00', text: 'Visit Laxmi Narayan Temple or missed monuments.', mapQuery: 'Laxmi Narayan Temple Orchha', done: false },
          { time: '11:00–13:00', text: 'Local market, souvenirs and relaxed cafe hopping.', mapQuery: 'Orchha Main Market', done: false },
          { time: '15:00–17:30', text: 'Betwa riverside walk & photography.', mapQuery: 'Betwa River Orchha', done: false },
          { time: '19:15–20:00', text: 'Leave Orchha for Jhansi station. Reach VGLJ by 20:00–20:15.', mapQuery: 'Virangana Lakshmibai Jhansi Junction', done: false },
          { time: '22:43–23:59', text: 'Board 22181 from VGLJ to NZM (arrives 04:10 on 3 Jan).', mapQuery: 'Virangana Lakshmibai Jhansi Junction', done: false }
        ]
      }
    ],
    budget: [
      { label: 'Sleeper return train tickets', low: 3000, high: 3600 },
      { label: 'Jhansi–Orchha cab transfers (return)', low: 1500, high: 2500 },
      { label: 'Stay – 2 nights / early arrival', low: 5000, high: 8000 },
      { label: 'Food, breakfast, cafes', low: 3500, high: 4500 },
      { label: 'Local transport / entry / misc.', low: 1500, high: 2200 }
    ],
    budgetTip: 'Book a 4-person room/cottage for check-in on 31 Dec 2026 and checkout on 2 Jan 2027. Inform the hotel about 2:15 AM arrival on 1 Jan and late luggage storage until 7 PM on 2 Jan.',
    checklist: [
      { text: 'Book both train legs for all 4 passengers; verify CNF/RAC status.', done: false },
      { text: 'Recheck train schedule, platform and PNR close to departure.', done: false },
      { text: 'Pre-book Jhansi–Orchha cab for 1:20 AM arrival; confirm night rate.', done: false },
      { text: 'Reserve hotel from 31 Dec night to cover 2 AM arrival on 1 Jan.', done: false },
      { text: 'Reach VGLJ by 20:00–20:15 for the 22:43 return train.', done: false }
    ],
    links: [
      { label: 'IRCTC Train Booking', url: 'https://www.irctc.co.in/nget/train-search' },
      { label: '12448 Timetable', url: 'https://indiarailinfo.com/train/pdf/1960' },
      { label: '22181 Timetable', url: 'https://www.confirmtkt.com/train-schedule/22181' },
      { label: 'MP Tourism – Orchha', url: 'https://www.mptourism.com/destination-orchha.php' },
      { label: 'Orchha Heritage Walk', url: 'https://www.mptourism.com/heritage-walk-orchha.html' },
      { label: 'Ram Raja Mandir', url: 'https://www.ramrajatemple.mp.gov.in/' }
    ],
    notes: 'Important: Recheck live train timings, seat availability, hotel policies, and local darshan/monument hours before travel.'
  };
}

export function createBlankTrip() {
  return {
    id: 'trip-' + Date.now(),
    title: 'My New Friends Getaway',
    kicker: 'NEW TRIP • DATES TBD',
    route: 'Home City → Destination → Home',
    meta: 'Train / Road • 4 friends • 2 nights',
    countdownIso: '2027-01-15T08:00',
    travelers: 4,
    theme: 'theme-aurora',
    coverImg: '',
    lockEnabled: true,
    passcode: 'TRIP27',
    adminPin: '9999',
    firebaseDbUrl: '',
    upiId: '',
    highlights: [
      { label: 'Departure', sub: 'Day 1', main: '08:00 AM' },
      { label: 'Arrival', sub: 'Day 1', main: '02:00 PM' },
      { label: 'Return', sub: 'Day 3', main: '06:00 PM' },
      { label: 'Squad', sub: 'Group', main: '4 Friends' }
    ],
    routeStops: [
      { title: 'Start', sub: 'Day 1', badge: 'Departure', mapQuery: '', note: 'Meet at boarding point 45 mins early.' },
      { title: 'Destination', sub: 'Day 1–2', badge: 'Explore', mapQuery: '', note: 'Check-in, sightseeing & cafes.' },
      { title: 'Return', sub: 'Day 3', badge: 'Home', mapQuery: '', note: 'Head back home with memories.' }
    ],
    transports: [{ tag: 'GOING', name: 'Express Train / Flight', from: 'City A', dep: '08:00', to: 'City B', arr: '14:00', cls: '4 Adults' }],
    friends: [{ name: 'You', role: 'Admin', status: 'Confirmed', upi: '' }],
    meetupPins: [],
    expenses: [],
    settledKeys: [],
    polls: [],
    memories: [],
    vaultDocs: [],
    weatherSummary: 'Use Gemini AI Smart Packing to fetch seasonal weather & packing advice for this destination.',
    packingList: [
      { id: 'pk-b1', text: 'Govt. ID Proof & Tickets', category: 'Documents', done: false },
      { id: 'pk-b2', text: 'Power Bank & Chargers', category: 'Tech', done: false }
    ],
    emergencyContacts: [
      { id: 'em-b1', label: 'National Emergency', phone: '112', note: '24x7 Police/Ambulance' },
      { id: 'em-b2', label: 'Railways Helpline', phone: '139', note: 'RailMadad' }
    ],
    chat: [{ id: 'm1', sender: 'You', role: 'Admin', text: 'New trip created! Drop your suggestions here.', time: 'Now' }],
    days: [{ title: 'Day 1 – Arrival & Exploration', dateIso: '2027-01-15', items: [{ time: '14:00–16:00', text: 'Hotel check-in and lunch.', mapQuery: '', done: false }] }],
    budget: [{ label: 'Transport', low: 4000, high: 5000 }, { label: 'Stay', low: 6000, high: 8000 }, { label: 'Food & Local', low: 3000, high: 4500 }],
    budgetTip: 'Confirm check-in timings and luggage storage in advance.',
    checklist: [{ text: 'Book transport tickets', done: false }, { text: 'Confirm hotel stay', done: false }],
    links: [{ label: 'IRCTC Booking', url: 'https://www.irctc.co.in/nget/train-search' }],
    notes: 'Double check live timings and weather before departure.'
  };
}
