// Fake data, shaped like the demo API. Only api.js may import this file.
// Prices are whole cents (kobo): 250000 is ₦2,500.

function tier(id, name, priceCents, capacity, sold) {
  return { id, name, priceCents, capacity, sold, seatsLeft: capacity - sold };
}

export const mockEvents = [
  { id: 'evt-lagos-tech', title: 'Lagos Tech Meetup', city: 'Lagos', venue: 'Landmark Centre', startsAt: '2027-01-16T17:00:00Z', status: 'published', tiers: [tier('tier-lagos-general', 'General', 500000, 100, 40), tier('tier-lagos-vip', 'VIP', 1500000, 10, 10)] },
  { id: 'evt-abuja-jazz', title: 'Abuja Jazz Night', city: 'Abuja', venue: 'Transcorp Hilton', startsAt: '2027-01-23T19:00:00Z', status: 'published', tiers: [tier('tier-jazz-standard', 'Standard', 800000, 200, 150), tier('tier-jazz-table', 'Table for four', 4000000, 20, 3)] },
  { id: 'evt-ibadan-food', title: 'Ibadan Food Fair', city: 'Ibadan', venue: 'Cultural Centre Mokola', startsAt: '2027-02-06T10:00:00Z', status: 'published', tiers: [tier('tier-food-entry', 'Entry', 250000, 500, 120)] },
  { id: 'evt-lagos-comedy', title: 'Lagos Comedy Night', city: 'Lagos', venue: 'Muson Centre', startsAt: '2027-02-13T18:30:00Z', status: 'published', tiers: [tier('tier-comedy-regular', 'Regular', 1000000, 2, 0), tier('tier-comedy-front', 'Front row', 2500000, 5, 3)] },
  { id: 'evt-ph-concert', title: 'Port Harcourt Live', city: 'Port Harcourt', venue: 'Hotel Presidential', startsAt: '2027-02-20T20:00:00Z', status: 'published', tiers: [tier('tier-concert-ga', 'General admission', 1200000, 50, 50)] },
  { id: 'evt-warri-festival', title: 'Warri Culture Festival', city: 'Warri', venue: 'Efferun Event Centre', startsAt: '2027-03-06T14:00:00Z', status: 'published', tiers: [tier('tier-warri-day', 'Day pass', 350000, 300, 290), tier('tier-warri-vip', 'VIP pass', 1200000, 30, 15)] },
  { id: 'evt-enugu-arts', title: 'Enugu Arts Weekend', city: 'Enugu', venue: 'Ngwo Park', startsAt: '2027-03-13T11:00:00Z', status: 'published', tiers: [tier('tier-arts-entry', 'Entry', 400000, 250, 80)] },
  { id: 'evt-abuja-book', title: 'Abuja Book & Ideas Fair', city: 'Abuja', venue: 'Thought Pyramid Art Centre', startsAt: '2027-03-20T09:00:00Z', status: 'published', tiers: [tier('tier-book-standard', 'Standard', 200000, 400, 90), tier('tier-book-workshop', 'Workshop', 900000, 40, 8)] },
  { id: 'evt-lagos-film', title: 'Lagos Indie Film Festival', city: 'Lagos', venue: 'Filmhouse IMAX', startsAt: '2027-04-03T16:00:00Z', status: 'published', tiers: [tier('tier-film-pass', 'Festival pass', 750000, 180, 180)] },
  { id: 'evt-ibadan-run', title: 'Ibadan City Fun Run', city: 'Ibadan', venue: 'Liberty Stadium', startsAt: '2027-04-10T06:30:00Z', status: 'published', tiers: [tier('tier-run-entry', 'Runner entry', 300000, 600, 220)] },
  { id: 'evt-warri-comedy', title: 'Warri Laugh Out Loud', city: 'Warri', venue: 'Delta Mall Hall', startsAt: '2027-04-17T19:00:00Z', status: 'published', tiers: [tier('tier-lol-regular', 'Regular', 600000, 120, 110), tier('tier-lol-front', 'Front row', 1400000, 20, 20)] },
  { id: 'evt-ph-food', title: 'Garden City Food Market', city: 'Port Harcourt', venue: 'Pleasure Park', startsAt: '2027-05-01T12:00:00Z', status: 'published', tiers: [tier('tier-market-entry', 'Entry', 250000, 450, 70)] },
  { id: 'evt-enugu-music', title: 'Enugu Sounds Live', city: 'Enugu', venue: 'Michael Okpara Square', startsAt: '2027-05-15T18:00:00Z', status: 'published', tiers: [tier('tier-sounds-ga', 'General', 850000, 350, 190), tier('tier-sounds-vip', 'VIP', 2000000, 35, 5)] },
  { id: 'evt-abuja-festival', title: 'Abuja Family Festival', city: 'Abuja', venue: 'Jabi Lake Park', startsAt: '2027-05-29T10:00:00Z', status: 'published', tiers: [tier('tier-family-entry', 'Family entry', 500000, 500, 200)] },
];
