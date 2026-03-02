/* ============================================================
   LSC Next-Gen Frontend - App.js
   Life Moment Pathfinder + Hash-based SPA Router
   All user-provided data is sanitized via esc() before rendering.
   ============================================================ */

(function () {
  'use strict';

  var API = '/api/v1';

  // --- API Client ---
  async function api(path) {
    var res = await fetch(API + path);
    if (!res.ok) throw new Error('API ' + res.status + ': ' + path);
    return res.json();
  }

  // --- SVG Icon System ---
  var ICONS = {
    briefcase:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/><path d="M2 12h20"/></svg>',
    lightbulb:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 21h6M12 3a6 6 0 014 10.5V17H8v-3.5A6 6 0 0112 3z"/></svg>',
    clipboard:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 2h6v2H9zM9 10h6M9 14h4"/></svg>',
    rocket:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2c3 4 4 8 4 12l-4 4-4-4c0-4 1-8 4-12zM5 18l3-3M19 18l-3-3"/><circle cx="12" cy="10" r="1.5"/></svg>',
    trending:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/></svg>',
    book:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg>',
    building:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22V18h6v4M8 6h2M14 6h2M8 10h2M14 10h2M8 14h2M14 14h2"/></svg>',
    computer:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    users:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 014-4h6a4 4 0 014 4v2"/><circle cx="19" cy="7" r="3"/><path d="M22 21v-1.5a3 3 0 00-3-3"/></svg>',
    baby:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="10" r="7"/><path d="M12 17v4M8 21h8"/><circle cx="9.5" cy="9" r="0.75" fill="currentColor"/><circle cx="14.5" cy="9" r="0.75" fill="currentColor"/><path d="M10 12.5a2 2 0 004 0"/></svg>',
    child:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="5" r="3"/><path d="M12 8v4m-4 8l4-8 4 8M6 20h12"/></svg>',
    teen:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="4" r="2.5"/><path d="M8 21v-7l-2-4 6-2 6 2-2 4v7"/></svg>',
    preschool:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="6" r="3"/><path d="M7 21l2-9h6l2 9M10 13l-3 3M14 13l3 3"/></svg>',
    pin:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>',
    ticket:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 10h20M9 4v16"/></svg>',
    card:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/></svg>',
    wifi:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 20h.01M2 8.82a15 15 0 0120 0M5 12.86a10 10 0 0114 0M8.5 16.43a5 5 0 017 0"/></svg>',
    people:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 014-4h6a4 4 0 014 4v2"/></svg>',
    map:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 6l8-3 6 3 8-3v18l-8 3-6-3-8 3z"/><path d="M9 3v18M15 6v18"/></svg>',
    globe:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10A15.3 15.3 0 0112 2z"/></svg>',
    search:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>',
    calendar:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    art:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><circle cx="8" cy="9" r="1.5" fill="currentColor"/><circle cx="16" cy="9" r="1.5" fill="currentColor"/><circle cx="7" cy="14" r="1.5" fill="currentColor"/><circle cx="17" cy="14" r="1.5" fill="currentColor"/><circle cx="12" cy="17" r="1.5" fill="currentColor"/></svg>',
    party:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 22L2 2l10 8-2 4 8 2zM14 6l2-4M18 10l4-2M16 16l2 4"/></svg>',
    game:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="6" width="20" height="12" rx="3"/><circle cx="17" cy="12" r="1" fill="currentColor"/><path d="M7 10v4M5 12h4"/></svg>',
    home:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12l9-9 9 9"/><path d="M5 10v10a1 1 0 001 1h3v-6h6v6h3a1 1 0 001-1V10"/></svg>',
    couch:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 12V8a2 2 0 012-2h12a2 2 0 012 2v4"/><path d="M2 14a2 2 0 012-2h16a2 2 0 012 2v2H2z"/><path d="M4 16v2M20 16v2M6 12v-1a1 1 0 011-1h10a1 1 0 011 1v1"/></svg>',
    grad:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3L1 9l11 6 9-4.91V17M5 13.18v4L12 21l7-3.82v-4"/></svg>',
    leaf:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A12.4 12.4 0 0017 8z"/><path d="M17 8c4-1 6-4 6-4S16 3 12 5s-5 6-5 6"/></svg>',
    pill:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10.5 1.5l12 12a4.24 4.24 0 010 6 4.24 4.24 0 01-6 0l-12-12a4.24 4.24 0 010-6 4.24 4.24 0 016 0z"/><path d="M8.5 8.5l7 7"/></svg>',
    lotus:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 21C7 17 3 12 3 8a5 5 0 019-3 5 5 0 019 3c0 4-4 9-9 13z"/></svg>',
    door:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="2" width="16" height="20" rx="1"/><circle cx="15" cy="12" r="1" fill="currentColor"/></svg>',
    pencil:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    bookmark:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>',
    flask:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 2h6M10 2v7L4 20a1 1 0 001 1h14a1 1 0 001-1L14 9V2"/><path d="M7 16h10"/></svg>',
    hand:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 11V6a2 2 0 00-4 0M14 10V4a2 2 0 00-4 0v6M10 9.5V5a2 2 0 00-4 0v9"/><path d="M18 11a2 2 0 014 0v3a8 8 0 01-8 8h-2c-2.5 0-3.78-.68-5.27-2.16L4 16.5a2 2 0 012.83-2.83L10 17"/></svg>',
    backpack:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="8" width="14" height="14" rx="2"/><path d="M8 8V6a4 4 0 018 0v2M9 14h6"/></svg>',
    phone:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 18h4"/></svg>',
    sunset:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 10V2M4.93 10.93l1.41 1.41M2 18h2M20 18h2M17.66 12.34l1.41-1.41"/><path d="M18 18a6 6 0 10-12 0"/><path d="M2 22h20"/></svg>',
    heart:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z"/></svg>',
    video:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4" width="15" height="16" rx="2"/><path d="M17 9l5-3v12l-5-3"/></svg>',
    disc:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>',
    monitor:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    printer:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9V2h12v7"/><rect x="2" y="9" width="20" height="9" rx="2"/><path d="M6 18v4h12v-4"/></svg>',
    fax:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M6 7V3h12v4M6 15h.01M10 15h.01"/></svg>',
    chat:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
    zap:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    warning:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    room:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
    handshake:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 14l5-5 4 4 6-6 5 5"/><path d="M17 7h5v5"/></svg>',
    job:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2M12 11v3"/></svg>',
    house:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12l9-9 9 9"/><path d="M5 10v10a1 1 0 001 1h3v-6h6v6h3a1 1 0 001-1V10"/></svg>',
  };

  function icon(name) {
    return '<span class="icon" aria-hidden="true">' + (ICONS[name] || '') + '</span>';
  }

  // --- Life Moment Configurations ---
  var LIFE_MOMENTS = [
    {
      id: 'business',
      icon: 'briefcase',
      label: 'Starting a Business',
      hint: 'Resources, rooms, computers',
      color: 'teal',
      title: "Starting a Business?",
      desc: "Your library has free resources to help at every stage. No membership fees, no subscriptions.",
      steps: [
        {
          question: "What stage are you at?",
          options: [
            { icon: 'lightbulb', label: 'Just an idea', desc: 'Exploring possibilities', value: 'idea' },
            { icon: 'clipboard', label: 'Planning', desc: 'Writing a plan, researching', value: 'planning' },
            { icon: 'rocket', label: 'Launching', desc: 'Ready to start', value: 'launching' },
            { icon: 'trending', label: 'Growing', desc: 'Already running, need help', value: 'growing' }
          ]
        },
        {
          question: "What do you need most?",
          options: [
            { icon: 'book', label: 'Research & books', desc: 'Market research, business guides', value: 'research' },
            { icon: 'building', label: 'A meeting space', desc: 'Free rooms for meetings', value: 'space' },
            { icon: 'computer', label: 'Computers & WiFi', desc: 'Free workstations, internet', value: 'tech' },
            { icon: 'users', label: 'Expert help', desc: 'Programs, workshops', value: 'help' }
          ]
        }
      ],
      getResults: function(answers) {
        return {
          title: "Here's what we have for aspiring entrepreneurs",
          sections: [
            { title: 'From Our Collection', icon: 'book', items: [
              { icon: 'bookmark', title: 'Business plan guides & templates', desc: 'How-to books, sample plans, industry research', action: 'Search catalog', href: '#/catalog?q=business+plan' },
              { icon: 'trending', title: 'Market research databases', desc: 'Free access to reference databases on library computers', action: 'Visit a branch', href: '#/branches' }
            ]},
            { title: 'Free Spaces', icon: 'building', items: [
              { icon: 'couch', title: 'Meeting rooms', desc: 'Book a free room for client meetings, planning sessions, or co-working', action: 'See rooms', href: '#/rooms', free: true },
              { icon: 'computer', title: 'Computer workstations', desc: '18 stations with internet, printing, and scanning. 2-hour sessions, no charge.', action: 'Tech help', href: '#/help', free: true }
            ]},
            { title: 'Programs & Events', icon: 'grad', items: [
              { icon: 'calendar', title: 'Workshops & events', desc: 'Check our events calendar for business-related programming', action: 'Browse events', href: '#/events' }
            ]}
          ]
        };
      }
    },
    {
      id: 'parent',
      icon: 'baby',
      label: 'New Parent',
      hint: 'Story time, kids programs',
      color: 'gold',
      title: "New Parent?",
      desc: "From baby storytime to homework help for older kids. Everything is free.",
      steps: [
        {
          question: "How old is your child?",
          options: [
            { icon: 'baby', label: '0-2 years', desc: 'Baby & toddler', value: 'baby' },
            { icon: 'preschool', label: '3-5 years', desc: 'Preschool', value: 'preschool' },
            { icon: 'child', label: '6-12 years', desc: 'School age', value: 'school' },
            { icon: 'teen', label: '13-18 years', desc: 'Teen', value: 'teen' }
          ]
        },
        {
          question: "What are you looking for?",
          options: [
            { icon: 'book', label: 'Books & media', desc: 'Age-appropriate reads', value: 'books' },
            { icon: 'party', label: 'Programs & events', desc: 'Story time, crafts, clubs', value: 'programs' },
            { icon: 'game', label: 'A space to play', desc: 'Indoor play, quiet rooms', value: 'space' },
            { icon: 'pencil', label: 'Homework help', desc: 'Tutoring, study space', value: 'homework' }
          ]
        }
      ],
      getResults: function(answers) {
        var age = answers[0] || 'baby';
        var searchQ = age === 'teen' ? 'young+adult' : age === 'school' ? 'children+books' : 'picture+books';
        return {
          title: "Here's what we have for families",
          sections: [
            { title: 'Programs', icon: 'party', items: [
              { icon: 'book', title: 'Story time & reading programs', desc: 'Weekly story time for babies, toddlers, and preschoolers. Reading challenges for all ages.', action: 'See programs', href: '#/programs', free: true },
              { icon: 'art', title: 'Events & activities', desc: 'Crafts, movie nights, STEM activities, and more', action: 'Browse events', href: '#/events', free: true }
            ]},
            { title: 'From Our Collection', icon: 'book', items: [
              { icon: 'bookmark', title: 'Books, audiobooks, DVDs', desc: 'Age-appropriate materials. Board books to YA novels.', action: 'Search catalog', href: '#/catalog?q=' + searchQ },
              { icon: 'game', title: 'Games & activities', desc: 'Board games, puzzles, STEM kits available for checkout', action: 'Search catalog', href: '#/catalog?q=games' }
            ]},
            { title: 'Spaces', icon: 'home', items: [
              { icon: 'couch', title: 'Quiet rooms & study spaces', desc: 'Calm spaces for nursing, reading together, or homework', action: 'See rooms', href: '#/rooms', free: true }
            ]}
          ]
        };
      }
    },
    {
      id: 'moved',
      icon: 'pin',
      label: 'Just Moved Here',
      hint: 'Library card, local info',
      color: 'green',
      title: "Just Moved to Little Schitt Creek?",
      desc: "Welcome! Your library card is free and unlocks everything.",
      steps: [
        {
          question: "What do you need first?",
          options: [
            { icon: 'ticket', label: 'A library card', desc: 'Free, takes 5 minutes', value: 'card' },
            { icon: 'wifi', label: 'WiFi & internet', desc: 'Free in all branches', value: 'wifi' },
            { icon: 'people', label: 'Meet people', desc: 'Community events', value: 'community' },
            { icon: 'map', label: 'Find my branch', desc: 'Closest location', value: 'branch' }
          ]
        }
      ],
      getResults: function(answers) {
        return {
          title: "Welcome to Little Schitt Creek!",
          sections: [
            { title: 'Get Started', icon: 'ticket', items: [
              { icon: 'card', title: 'Get your free library card', desc: 'Bring a photo ID and proof of address to any branch. Takes 5 minutes. Unlocks everything.', action: 'Find a branch', href: '#/branches', free: true },
              { icon: 'wifi', title: 'Free WiFi & computers', desc: 'Two WiFi networks available at all locations. No card needed for guest access.', action: 'WiFi help', href: '#/help', free: true }
            ]},
            { title: 'Get Connected', icon: 'people', items: [
              { icon: 'calendar', title: 'Community events', desc: 'Book clubs, workshops, classes, and community gatherings. Great way to meet neighbors.', action: 'See events', href: '#/events', free: true },
              { icon: 'book', title: 'Reading programs', desc: 'Join a challenge and connect with other readers in your community', action: 'See programs', href: '#/programs', free: true }
            ]},
            { title: 'Explore', icon: 'globe', items: [
              { icon: 'map', title: 'All branch locations', desc: '9 branches across Little Schitt Creek. Find the one nearest you.', action: 'See locations', href: '#/branches' },
              { icon: 'search', title: 'Search our catalog', desc: '50,000+ books, DVDs, audiobooks, and more. All free to borrow.', action: 'Search now', href: '#/catalog', free: true }
            ]}
          ]
        };
      }
    },
    {
      id: 'learning',
      icon: 'lightbulb',
      label: 'Learning Something New',
      hint: 'Books, classes, databases',
      color: 'teal',
      title: "Learning Something New?",
      desc: "Books, databases, programs, and study spaces. All free.",
      steps: [
        {
          question: "What do you want to learn?",
          options: [
            { icon: 'computer', label: 'Technology', desc: 'Computers, coding, digital skills', value: 'tech' },
            { icon: 'art', label: 'Creative skills', desc: 'Art, music, writing, crafts', value: 'creative' },
            { icon: 'briefcase', label: 'Career skills', desc: 'Resume, job search, certifications', value: 'career' },
            { icon: 'flask', label: 'Something else', desc: 'Languages, science, history...', value: 'other' }
          ]
        },
        {
          question: "How do you like to learn?",
          options: [
            { icon: 'bookmark', label: 'Reading', desc: 'Books and articles', value: 'read' },
            { icon: 'video', label: 'Watching', desc: 'Videos and tutorials', value: 'watch' },
            { icon: 'users', label: 'With others', desc: 'Classes and groups', value: 'group' },
            { icon: 'monitor', label: 'Hands-on', desc: 'Practice and projects', value: 'handson' }
          ]
        }
      ],
      getResults: function(answers) {
        var topic = answers[0] || 'tech';
        var q = topic === 'tech' ? 'computers+technology' : topic === 'creative' ? 'art+crafts' : topic === 'career' ? 'career+resume' : 'learning';
        return {
          title: "Here's how we can help you learn",
          sections: [
            { title: 'From Our Collection', icon: 'book', items: [
              { icon: 'bookmark', title: 'Books & guides', desc: 'How-to books, textbooks, and reference materials on your topic', action: 'Search catalog', href: '#/catalog?q=' + q },
              { icon: 'disc', title: 'DVDs & media', desc: 'Instructional videos, documentaries, and educational content', action: 'Search catalog', href: '#/catalog?q=' + q + '+dvd' }
            ]},
            { title: 'Programs & Classes', icon: 'grad', items: [
              { icon: 'calendar', title: 'Workshops & classes', desc: 'Check our events calendar for classes in your area of interest', action: 'Browse events', href: '#/events', free: true },
              { icon: 'book', title: 'Reading programs', desc: 'Structured reading challenges to keep you motivated', action: 'See programs', href: '#/programs', free: true }
            ]},
            { title: 'Free Resources', icon: 'computer', items: [
              { icon: 'monitor', title: 'Computer workstations', desc: '18 stations with internet access. Practice, research, and explore.', action: 'Tech help', href: '#/help', free: true },
              { icon: 'couch', title: 'Study rooms', desc: 'Quiet spaces to focus without distraction', action: 'See rooms', href: '#/rooms', free: true }
            ]}
          ]
        };
      }
    },
    {
      id: 'toughtime',
      icon: 'handshake',
      label: 'Going Through a Tough Time',
      hint: 'Resources, support, privacy',
      color: 'gold',
      title: "Going Through a Tough Time?",
      desc: "The library is a safe, judgment-free space. We're here to help.",
      steps: [
        {
          question: "What kind of support would help?",
          options: [
            { icon: 'briefcase', label: 'Job search', desc: 'Resume, applications, interviews', value: 'job' },
            { icon: 'home', label: 'Housing & basics', desc: 'Shelter, food, utilities', value: 'housing' },
            { icon: 'heart', label: 'Mental health', desc: 'Support, coping, resources', value: 'mental' },
            { icon: 'phone', label: 'Just need internet', desc: 'WiFi, phone charging, quiet space', value: 'internet' }
          ]
        }
      ],
      getResults: function(answers) {
        return {
          title: "You're welcome here. Here's how we can help.",
          sections: [
            { title: 'Immediate Access', icon: 'zap', items: [
              { icon: 'wifi', title: 'Free WiFi & charging', desc: 'No library card needed for guest WiFi. Power outlets at every computer station.', action: 'WiFi help', href: '#/help', free: true },
              { icon: 'computer', title: 'Computer access', desc: 'Use our computers for job applications, email, housing searches. 2-hour sessions.', action: 'Find a branch', href: '#/branches', free: true },
              { icon: 'printer', title: 'Printing & scanning', desc: 'Print resumes and documents. B&W $0.10/page. Scanning is free.', action: 'Print help', href: '#/help' }
            ]},
            { title: 'Support & Resources', icon: 'heart', items: [
              { icon: 'bookmark', title: 'Self-help & wellness books', desc: 'Coping strategies, mindfulness, personal development', action: 'Search catalog', href: '#/catalog?q=self+help+wellness' },
              { icon: 'calendar', title: 'Community programs', desc: 'Free programs and events that can help you connect and learn new skills', action: 'See events', href: '#/events', free: true },
              { icon: 'couch', title: 'A quiet, safe space', desc: 'Come sit, read, rest, use the restrooms. No purchase necessary. No questions asked.', action: 'Find a branch', href: '#/branches', free: true }
            ]}
          ]
        };
      }
    },
    {
      id: 'cannabis',
      icon: 'leaf',
      label: 'Curious About Cannabis',
      hint: 'Education, not products',
      color: 'green',
      title: "Curious About Cannabis?",
      desc: "Free, evidence-based classes. Education only, no products.",
      steps: [
        {
          question: "What are you interested in?",
          options: [
            { icon: 'grad', label: 'The basics', desc: 'THC, CBD, how it works', value: 'basics' },
            { icon: 'pill', label: 'Drug interactions', desc: 'Medication safety', value: 'interactions' },
            { icon: 'lotus', label: 'Wellness & health', desc: 'Pain, sleep, anxiety', value: 'wellness' },
            { icon: 'search', label: 'Strain research', desc: 'Browse our strain guide', value: 'strains' }
          ]
        }
      ],
      getResults: function(answers) {
        var choice = answers[0] || 'basics';
        return {
          title: "Here's what we offer (all free, all educational)",
          sections: [
            { title: 'Free Classes', icon: 'grad', items: [
              { icon: 'bookmark', title: 'Cannabis 101', desc: 'THC vs CBD, safe consumption, what the research says. 90 min, monthly.', action: 'Full details', href: '#/cannabis', free: true },
              { icon: 'pill', title: 'Drug Interactions', desc: 'How cannabis interacts with medications. Led by a licensed pharmacist.', action: 'Full details', href: '#/cannabis', free: true },
              { icon: 'lotus', title: 'CBD for Pain & Sleep', desc: 'Evidence-based info on CBD. Dosing, product types, labels. Nurse practitioner.', action: 'Full details', href: '#/cannabis', free: true }
            ]},
            { title: 'Reference Tools', icon: 'search', items: [
              { icon: 'leaf', title: 'Strain browser', desc: 'Search our database of strains with THC/CBD content, effects, and flavors', action: 'Browse strains', href: '#/cannabis' },
              { icon: 'warning', title: 'Drug interaction reference', desc: 'Quick reference for cannabis interactions with common medications', action: 'View reference', href: '#/cannabis' }
            ]}
          ]
        };
      }
    },
    {
      id: 'space',
      icon: 'door',
      label: 'Need a Space',
      hint: 'Study, meet, create',
      color: 'teal',
      title: "Need a Space?",
      desc: "Quiet rooms, meeting rooms, computer labs. All free to use.",
      steps: [
        {
          question: "What do you need the space for?",
          options: [
            { icon: 'book', label: 'Quiet study', desc: 'Focus without distraction', value: 'study' },
            { icon: 'users', label: 'Group meeting', desc: 'Club, team, class', value: 'meeting' },
            { icon: 'computer', label: 'Computer work', desc: 'Internet, printing, research', value: 'computer' },
            { icon: 'art', label: 'Creative project', desc: 'Art, writing, maker space', value: 'create' }
          ]
        }
      ],
      getResults: function(answers) {
        return {
          title: "We've got a space for that",
          sections: [
            { title: 'Available Spaces', icon: 'couch', items: [
              { icon: 'door', title: 'Meeting rooms', desc: 'Various sizes, some with AV equipment. Book for free.', action: 'See rooms', href: '#/rooms', free: true },
              { icon: 'computer', title: 'Computer stations', desc: '18 stations across two branches. 2-hour sessions.', action: 'Tech help', href: '#/help', free: true },
              { icon: 'printer', title: 'Printing & scanning', desc: 'B&W $0.10/page, color $0.25/page. Scanning is free.', action: 'Print help', href: '#/help' }
            ]},
            { title: 'Find a Branch', icon: 'pin', items: [
              { icon: 'map', title: 'All 9 locations', desc: 'Find the nearest branch with the amenities you need', action: 'See locations', href: '#/branches' }
            ]}
          ]
        };
      }
    },
    {
      id: 'kid',
      icon: 'backpack',
      label: 'Helping Your Kid',
      hint: 'Homework, tutoring, reading',
      color: 'gold',
      title: "Helping Your Kid with School?",
      desc: "Homework help, reading programs, and quiet study spaces. All free.",
      steps: [
        {
          question: "What does your child need?",
          options: [
            { icon: 'pencil', label: 'Homework help', desc: 'Research, writing, projects', value: 'homework' },
            { icon: 'bookmark', label: 'Something to read', desc: 'Books at their level', value: 'reading' },
            { icon: 'flask', label: 'STEM activities', desc: 'Science, math, coding', value: 'stem' },
            { icon: 'hand', label: 'A quiet place', desc: 'Study space after school', value: 'space' }
          ]
        }
      ],
      getResults: function(answers) {
        return {
          title: "Here's how we support students",
          sections: [
            { title: 'Academic Support', icon: 'grad', items: [
              { icon: 'computer', title: 'Free computer access', desc: 'Research, write papers, print assignments. All free.', action: 'Tech help', href: '#/help', free: true },
              { icon: 'book', title: 'Reference materials', desc: 'Encyclopedias, databases, and research tools', action: 'Search catalog', href: '#/catalog?q=reference' }
            ]},
            { title: 'Programs', icon: 'calendar', items: [
              { icon: 'bookmark', title: 'Reading challenges', desc: 'Keep kids reading with structured programs and goals', action: 'See programs', href: '#/programs', free: true },
              { icon: 'party', title: 'After-school events', desc: 'STEM workshops, craft programs, homework clubs', action: 'See events', href: '#/events', free: true }
            ]},
            { title: 'Spaces', icon: 'couch', items: [
              { icon: 'door', title: 'Quiet study rooms', desc: 'Distraction-free spaces for focused study time', action: 'See rooms', href: '#/rooms', free: true }
            ]}
          ]
        };
      }
    },
    {
      id: 'digital',
      icon: 'phone',
      label: 'Exploring Digital',
      hint: 'WiFi, printing, computers',
      color: 'teal',
      title: "Need Technology Help?",
      desc: "WiFi, computers, printing, scanning. We'll walk you through it.",
      steps: [
        {
          question: "What do you need help with?",
          options: [
            { icon: 'wifi', label: 'WiFi & internet', desc: 'Get connected', value: 'wifi' },
            { icon: 'printer', label: 'Printing', desc: 'Print from any device', value: 'printing' },
            { icon: 'computer', label: 'Using a computer', desc: 'Basic skills help', value: 'computer' },
            { icon: 'phone', label: 'My phone or tablet', desc: 'Device help', value: 'device' }
          ]
        }
      ],
      getResults: function(answers) {
        return {
          title: "We've got step-by-step guides for all of it",
          sections: [
            { title: 'Guides & Help', icon: 'clipboard', items: [
              { icon: 'wifi', title: 'WiFi setup guide', desc: 'Step-by-step instructions for connecting to our free WiFi networks', action: 'WiFi guide', href: '#/help', free: true },
              { icon: 'printer', title: 'Printing guide', desc: 'How to print from library computers, your phone, or your laptop', action: 'Print guide', href: '#/help' },
              { icon: 'fax', title: 'Scanning guide', desc: 'Free scanning to email or USB drive', action: 'Scan guide', href: '#/help', free: true }
            ]},
            { title: 'In-Person Help', icon: 'hand', items: [
              { icon: 'computer', title: 'Computer stations', desc: 'Staff can help you get started on a library computer', action: 'Find a branch', href: '#/branches', free: true },
              { icon: 'chat', title: 'Ask a librarian', desc: 'Visit any branch for one-on-one tech help. No appointment needed.', action: 'Contact us', href: '#/contact', free: true }
            ]}
          ]
        };
      }
    },
    {
      id: 'retired',
      icon: 'sunset',
      label: 'Retired & Reinventing',
      hint: 'Programs, clubs, wellness',
      color: 'gold',
      title: "Retired and Exploring?",
      desc: "Book clubs, wellness classes, cannabis education, volunteering. All free.",
      steps: [
        {
          question: "What interests you?",
          options: [
            { icon: 'book', label: 'Reading & books', desc: 'Book clubs, new releases', value: 'reading' },
            { icon: 'lotus', label: 'Health & wellness', desc: 'Cannabis ed, wellness programs', value: 'wellness' },
            { icon: 'computer', label: 'Technology', desc: 'Learn computers, phones', value: 'tech' },
            { icon: 'people', label: 'Social connection', desc: 'Meet people, volunteer', value: 'social' }
          ]
        }
      ],
      getResults: function(answers) {
        var choice = answers[0] || 'reading';
        return {
          title: "Here's what we have for you",
          sections: [
            { title: 'Programs', icon: 'calendar', items: [
              { icon: 'bookmark', title: 'Reading programs & book clubs', desc: 'Structured reading challenges and social book discussions', action: 'See programs', href: '#/programs', free: true },
              { icon: 'party', title: 'Events & workshops', desc: 'Regular programming for all interests and skill levels', action: 'Browse events', href: '#/events', free: true }
            ]},
            { title: 'Health & Wellness', icon: 'lotus', items: [
              { icon: 'leaf', title: 'Cannabis education', desc: 'Seniors guide, drug interaction classes, CBD info. Led by pharmacists.', action: 'Learn more', href: '#/cannabis', free: true },
              { icon: 'book', title: 'Health & wellness books', desc: 'Books on aging well, nutrition, exercise, mindfulness', action: 'Search catalog', href: '#/catalog?q=health+wellness+aging' }
            ]},
            { title: 'Technology Help', icon: 'computer', items: [
              { icon: 'phone', title: 'Tech help & classes', desc: 'One-on-one help with computers, phones, tablets, and the internet', action: 'Tech help', href: '#/help', free: true },
              { icon: 'wifi', title: 'Free WiFi & computers', desc: 'Use our computers or bring your own device. Staff can help.', action: 'Find a branch', href: '#/branches', free: true }
            ]}
          ]
        };
      }
    }
  ];

  // --- Router ---
  var routes = {
    '/': renderHome,
    '/pathfinder': renderPathfinder,
    '/catalog': renderCatalog,
    '/events': renderEvents,
    '/branches': renderBranches,
    '/rooms': renderRooms,
    '/programs': renderPrograms,
    '/cannabis': renderCannabis,
    '/help': renderHelp,
    '/about': renderAbout,
    '/contact': renderContact,
  };

  function getRoute() {
    var hash = location.hash.slice(1) || '/';
    return hash.split('?')[0];
  }

  function getParams() {
    var hash = location.hash.slice(1) || '/';
    var idx = hash.indexOf('?');
    if (idx === -1) return {};
    return Object.fromEntries(new URLSearchParams(hash.slice(idx + 1)));
  }

  function navigate() {
    var route = getRoute();
    var app = document.getElementById('app');
    var tmplId = 'tmpl-' + (route === '/' ? 'home' : route.slice(1));
    var tmpl = document.getElementById(tmplId);

    if (tmpl) {
      app.textContent = '';
      app.appendChild(tmpl.content.cloneNode(true));
      var handler = routes[route];
      if (handler) handler(getParams());
    } else {
      app.textContent = '';
      var wrap = document.createElement('div');
      wrap.className = 'section';
      var inner = document.createElement('div');
      inner.className = 'container';
      var h = document.createElement('h1');
      h.textContent = 'Page Not Found';
      var p = document.createElement('p');
      var a = document.createElement('a');
      a.href = '#/';
      a.textContent = 'Return home';
      p.appendChild(a);
      inner.appendChild(h);
      inner.appendChild(p);
      wrap.appendChild(inner);
      app.appendChild(wrap);
    }

    // Close mobile drawer
    closeMobileDrawer();

    // Scroll to top
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', navigate);

  // --- Helpers ---
  function $(id) { return document.getElementById(id); }

  function esc(str) {
    if (str == null) return '';
    var d = document.createElement('div');
    d.textContent = String(str);
    return d.innerHTML;
  }

  function truncate(str, len) {
    if (!str) return '';
    return str.length > len ? str.slice(0, len) + '...' : str;
  }

  function formatDate(d) {
    if (!d) return '';
    var dt = new Date(d);
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatTime(d) {
    if (!d) return '';
    var dt = new Date(d);
    return dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  function setContent(container, htmlStr) {
    container.innerHTML = htmlStr;
  }

  function showLoading(elem) {
    elem.textContent = '';
    var d = document.createElement('div');
    d.className = 'loading';
    d.textContent = 'Loading...';
    elem.appendChild(d);
  }

  function showEmpty(elem, msg) {
    elem.textContent = '';
    var d = document.createElement('div');
    d.className = 'empty-state';
    d.textContent = msg || 'Nothing to show yet.';
    elem.appendChild(d);
  }

  function showError(elem, msg) {
    elem.textContent = '';
    var d = document.createElement('div');
    d.className = 'error-state';
    d.textContent = msg || 'Something went wrong.';
    elem.appendChild(d);
  }

  function badgeHtml(text, type) {
    return '<span class="badge badge-' + (type || 'gray') + '">' + esc(text) + '</span>';
  }

  // --- Card Renderers ---
  function eventCardHtml(ev) {
    var img = ev.image_url || ev.image;
    var imgHtml = img ? '<img class="card-img" src="' + esc(img) + '" alt="" loading="lazy">' : '';
    var date = ev.start_time || ev.start_date || ev.date;
    var audience = ev.audience || ev.age_group;
    return '<div class="card">'
      + imgHtml
      + '<div class="card-body">'
      + '<div class="card-meta">' + esc(formatDate(date)) + (date ? ' &middot; ' + esc(formatTime(date)) : '') + '</div>'
      + '<h3 class="card-title">' + esc(ev.title || ev.name) + '</h3>'
      + '<p class="card-desc">' + esc(truncate(ev.description, 120)) + '</p>'
      + '</div>'
      + '<div class="card-footer">'
      + (ev.category ? badgeHtml(ev.category, 'teal') : '')
      + (audience ? badgeHtml(audience, 'gold') : '')
      + (ev.location ? badgeHtml(ev.location, 'gray') : '')
      + '</div></div>';
  }

  function strainCardHtml(s) {
    var effects = s.effects || [];
    var flavors = s.flavors || [];
    var typeBadge = s.type ? badgeHtml(s.type, s.type === 'sativa' ? 'green' : s.type === 'indica' ? 'teal' : 'gold') : '';
    return '<div class="card"><div class="card-body">'
      + '<h3 class="card-title">' + esc(s.name) + '</h3>'
      + '<div class="strain-stats">'
      + (s.thc_content != null ? '<span class="strain-stat"><strong>THC:</strong> ' + esc(s.thc_content) + '%</span>' : '')
      + (s.cbd_content != null ? '<span class="strain-stat"><strong>CBD:</strong> ' + esc(s.cbd_content) + '%</span>' : '')
      + '</div>'
      + (effects.length ? '<div class="effects-list">' + effects.map(function(e) { return badgeHtml(e, 'green'); }).join('') + '</div>' : '')
      + (flavors.length ? '<div class="flavors-list">' + flavors.map(function(f) { return badgeHtml(f, 'gold'); }).join('') + '</div>' : '')
      + '</div><div class="card-footer">' + typeBadge + '</div></div>';
  }

  // --- HOME ---
  async function renderHome() {
    // Render life moment tiles
    var grid = $('moments-grid');
    if (grid) {
      setContent(grid, LIFE_MOMENTS.map(function(m) {
        return '<a href="#/pathfinder?moment=' + esc(m.id) + '" class="moment-tile" role="button">'
          + '<span class="moment-icon">' + icon(m.icon) + '</span>'
          + '<span class="moment-label">' + esc(m.label) + '</span>'
          + '<span class="moment-hint">' + esc(m.hint) + '</span>'
          + '</a>';
      }).join(''));
    }

    // Home ask button
    var askBtn = $('home-ask-btn');
    if (askBtn) {
      askBtn.onclick = function() { openChat(); };
    }

    // Load upcoming events
    var eventsEl = $('home-events');
    if (eventsEl) {
      showLoading(eventsEl);
      try {
        var evData = await api('/events?per_page=6&page=1');
        var events = evData.data || evData.items || [];
        if (events.length === 0) { showEmpty(eventsEl, 'No upcoming events.'); return; }
        setContent(eventsEl, events.slice(0, 6).map(eventCardHtml).join(''));
      } catch (e) {
        showError(eventsEl, 'Could not load events.');
      }
    }
  }

  // --- PATHFINDER ---
  function renderPathfinder(params) {
    var momentId = params.moment;
    var moment = LIFE_MOMENTS.find(function(m) { return m.id === momentId; });
    if (!moment) { location.hash = '#/'; return; }

    // Set header
    // icon() returns trusted static SVG from ICONS map — safe for innerHTML
    $('pathfinder-icon').innerHTML = icon(moment.icon);
    $('pathfinder-title').textContent = moment.title;
    $('pathfinder-desc').textContent = moment.desc;
    $('pathfinder-back').onclick = function() { location.hash = '#/'; };

    var totalSteps = moment.steps.length + 1; // +1 for results
    var currentStep = 0;
    var answers = [];

    renderStep();

    function renderStep() {
      var body = $('pathfinder-body');
      var actions = $('pathfinder-actions');
      var progress = $('pathfinder-progress');

      // Progress bar
      var progHtml = '';
      for (var i = 0; i < totalSteps; i++) {
        var cls = i < currentStep ? 'pf-step done' : (i === currentStep ? 'pf-step active' : 'pf-step');
        progHtml += '<div class="' + cls + '"></div>';
      }
      setContent(progress, progHtml);

      if (currentStep < moment.steps.length) {
        // Question step
        var step = moment.steps[currentStep];
        var html = '<h2 class="pf-question">' + esc(step.question) + '</h2>'
          + '<div class="pf-options">'
          + step.options.map(function(opt) {
              return '<button class="pf-option" data-value="' + esc(opt.value) + '">'
                + '<span class="pf-option-icon">' + icon(opt.icon) + '</span>'
                + '<span class="pf-option-label">' + esc(opt.label) + '</span>'
                + '<span class="pf-option-desc">' + esc(opt.desc) + '</span>'
                + '</button>';
            }).join('')
          + '</div>';
        setContent(body, html);

        // Option click handlers
        body.querySelectorAll('.pf-option').forEach(function(btn) {
          btn.onclick = function() {
            answers.push(btn.dataset.value);
            currentStep++;
            renderStep();
          };
        });

        setContent(actions, '<button class="btn btn-outline btn-sm" id="pf-ask-btn">Not sure? Ask a librarian</button>');
        $('pf-ask-btn').onclick = function() {
          openChat("I'm looking at the '" + moment.label + "' path and I'm not sure which option to pick. Can you help?");
        };

      } else {
        // Results step
        var results = moment.getResults(answers);
        var html = '<div class="pf-results-intro"><h2>' + esc(results.title) + '</h2>'
          + '<p>Everything listed below is available at your library.</p></div>';

        results.sections.forEach(function(sec) {
          html += '<div class="pf-results-section">';
          html += '<h3>' + icon(sec.icon) + ' ' + esc(sec.title) + '</h3>';
          sec.items.forEach(function(item) {
            html += '<a href="' + esc(item.href) + '" class="pf-result-card">'
              + '<div class="pf-result-icon">' + icon(item.icon) + '</div>'
              + '<div class="pf-result-info">'
              + '<h4>' + esc(item.title) + (item.free ? '<span class="pf-free-tag">Free</span>' : '') + '</h4>'
              + '<p>' + esc(item.desc) + '</p>'
              + '<span class="pf-result-action">' + esc(item.action) + ' &rarr;</span>'
              + '</div></a>';
          });
          html += '</div>';
        });

        setContent(body, html);

        setContent(actions,
          '<button class="btn btn-outline btn-sm" id="pf-restart-btn">Start over</button>'
          + '<button class="btn btn-primary btn-sm" id="pf-chat-btn">Need more help? Ask a librarian</button>');

        $('pf-restart-btn').onclick = function() {
          currentStep = 0;
          answers = [];
          renderStep();
        };
        $('pf-chat-btn').onclick = function() {
          openChat("I just explored the '" + moment.label + "' resources. Can you help me find something more specific?");
        };
      }
    }
  }

  // --- CATALOG ---
  var catalogState = { q: '', page: 1, type: '' };

  async function renderCatalog(params) {
    if (params.q) catalogState.q = params.q;
    var form = $('catalog-search-form');
    var input = $('catalog-q');
    var results = $('catalog-results');
    var pagination = $('catalog-pagination');
    var filtersEl = $('catalog-filters');

    input.value = catalogState.q;

    form.onsubmit = function(e) {
      e.preventDefault();
      catalogState.q = input.value.trim();
      catalogState.page = 1;
      doCatalogSearch();
    };

    if (catalogState.q) doCatalogSearch();

    async function doCatalogSearch() {
      if (!catalogState.q) return;
      showLoading(results);
      pagination.textContent = '';
      try {
        var url = '/catalog/search?q=' + encodeURIComponent(catalogState.q) + '&per_page=12&page=' + catalogState.page;
        if (catalogState.type) url += '&type=' + encodeURIComponent(catalogState.type);
        var data = await api(url);
        var items = data.items || data.data || [];

        if (data.facets && data.facets.type) {
          var sel = $('filter-type');
          var optHtml = '<option value="">All</option>';
          Object.entries(data.facets.type).forEach(function(entry) {
            var t = entry[0], count = entry[1];
            optHtml += '<option value="' + esc(t) + '"' + (t === catalogState.type ? ' selected' : '') + '>' + esc(t) + ' (' + esc(count) + ')</option>';
          });
          setContent(sel, optHtml);
          sel.onchange = function() { catalogState.type = sel.value; catalogState.page = 1; doCatalogSearch(); };
          filtersEl.hidden = false;
        }

        if (items.length === 0) { showEmpty(results, 'No results found.'); return; }

        setContent(results, items.map(function(item) {
          var cover = item.cover_url || item.cover_image;
          var coverHtml = cover
            ? '<img class="catalog-cover" src="' + esc(cover) + '" alt="" loading="lazy">'
            : '<div class="catalog-cover-placeholder">' + icon('book') + '</div>';
          var status = item.status || item.availability_status;
          var statusBadge = status
            ? badgeHtml(status, status === 'available' ? 'green' : status === 'checked_out' ? 'red' : 'gray')
            : '';
          return '<div class="catalog-item">'
            + coverHtml
            + '<div class="catalog-info">'
            + '<h3>' + esc(item.title) + '</h3>'
            + '<div class="author">' + esc(item.author || item.authors || '') + '</div>'
            + (item.type ? badgeHtml(item.type, 'teal') : '') + ' ' + statusBadge
            + (item.isbn ? '<div class="card-meta">ISBN: ' + esc(item.isbn) + '</div>' : '')
            + '</div></div>';
        }).join(''));

        var totalPages = data.pages || data.total_pages || 1;
        if (totalPages > 1) {
          var pgHtml = '';
          if (catalogState.page > 1) pgHtml += '<button data-page="' + (catalogState.page - 1) + '">&laquo; Prev</button>';
          for (var p = 1; p <= Math.min(totalPages, 7); p++) {
            pgHtml += '<button data-page="' + p + '"' + (p === catalogState.page ? ' class="active"' : '') + '>' + p + '</button>';
          }
          if (catalogState.page < totalPages) pgHtml += '<button data-page="' + (catalogState.page + 1) + '">Next &raquo;</button>';
          setContent(pagination, pgHtml);
          pagination.querySelectorAll('button').forEach(function(btn) {
            btn.onclick = function() { catalogState.page = +btn.dataset.page; doCatalogSearch(); };
          });
        }
      } catch (e) {
        showError(results, 'Search failed. Please try again.');
      }
    }
  }

  // --- EVENTS ---
  async function renderEvents() {
    var grid = $('events-grid');
    var pagination = $('events-pagination');
    var filters = $('event-filters');
    var page = 1;
    var activeFilter = 'all';

    async function loadEvents() {
      showLoading(grid);
      try {
        var data = await api('/events?per_page=12&page=' + page);
        var events = data.data || data.items || [];
        if (events.length === 0) { showEmpty(grid, 'No upcoming events.'); return; }

        var cats = [];
        var seen = {};
        events.forEach(function(e) {
          if (e.category && !seen[e.category]) { cats.push(e.category); seen[e.category] = true; }
        });
        if (cats.length > 0 && filters.children.length <= 1) {
          cats.forEach(function(cat) {
            var btn = document.createElement('button');
            btn.className = 'filter-btn';
            btn.dataset.filter = cat;
            btn.textContent = cat;
            filters.appendChild(btn);
          });
        }
        filters.querySelectorAll('.filter-btn').forEach(function(btn) {
          btn.classList.toggle('active', btn.dataset.filter === activeFilter);
          btn.onclick = function() {
            activeFilter = btn.dataset.filter;
            renderFiltered(events);
            filters.querySelectorAll('.filter-btn').forEach(function(b) { b.classList.toggle('active', b.dataset.filter === activeFilter); });
          };
        });

        renderFiltered(events);

        var totalPages = (data.pagination && data.pagination.pages) || data.pages || 1;
        if (totalPages > 1) {
          var pgHtml = '';
          if (page > 1) pgHtml += '<button data-page="' + (page - 1) + '">&laquo; Prev</button>';
          for (var p = 1; p <= Math.min(totalPages, 7); p++) {
            pgHtml += '<button data-page="' + p + '"' + (p === page ? ' class="active"' : '') + '>' + p + '</button>';
          }
          if (page < totalPages) pgHtml += '<button data-page="' + (page + 1) + '">Next &raquo;</button>';
          setContent(pagination, pgHtml);
          pagination.querySelectorAll('button').forEach(function(btn) {
            btn.onclick = function() { page = +btn.dataset.page; loadEvents(); };
          });
        }
      } catch (e) {
        showError(grid, 'Could not load events.');
      }
    }

    function renderFiltered(events) {
      var filtered = activeFilter === 'all' ? events : events.filter(function(e) { return e.category === activeFilter; });
      setContent(grid, filtered.map(eventCardHtml).join(''));
    }

    loadEvents();
  }

  // --- BRANCHES ---
  async function renderBranches() {
    var grid = $('branches-grid');
    showLoading(grid);
    try {
      var data = await api('/branches');
      var branches = Array.isArray(data) ? data : (data.data || data.items || []);
      if (branches.length === 0) { showEmpty(grid, 'No branch information available.'); return; }

      setContent(grid, branches.map(function(b) {
        var hoursHtml = '';
        if (b.hours && typeof b.hours === 'object') {
          hoursHtml = '<dl class="branch-hours">';
          Object.keys(b.hours).forEach(function(day) {
            var hrs = b.hours[day];
            hoursHtml += '<dt>' + esc(day) + ':</dt><dd>' + esc(typeof hrs === 'string' ? hrs : hrs.open + ' - ' + hrs.close) + '</dd>';
          });
          hoursHtml += '</dl>';
        }
        var amenities = b.amenities || [];
        var amenityHtml = amenities.length
          ? '<div class="amenity-list">' + amenities.map(function(a) { return badgeHtml(a, 'teal'); }).join('') + '</div>'
          : '';

        return '<div class="card"><div class="card-body">'
          + '<h3 class="card-title">' + esc(b.name) + '</h3>'
          + '<div class="card-meta">' + esc(b.address || '') + '</div>'
          + (b.phone ? '<div class="card-meta">Phone: <a href="tel:' + esc(b.phone) + '">' + esc(b.phone) + '</a></div>' : '')
          + hoursHtml
          + amenityHtml
          + '</div></div>';
      }).join(''));
    } catch (e) {
      showError(grid, 'Could not load branch information.');
    }
  }

  // --- ROOMS ---
  async function renderRooms() {
    var grid = $('rooms-grid');
    showLoading(grid);
    try {
      var data = await api('/rooms');
      var rooms = data.items || data.data || [];
      if (rooms.length === 0) { showEmpty(grid, 'No meeting rooms available.'); return; }

      setContent(grid, rooms.map(function(r) {
        var amenities = r.amenities || [];
        return '<div class="card"><div class="card-body">'
          + '<h3 class="card-title">' + esc(r.name) + '</h3>'
          + (r.capacity ? '<div class="room-capacity">Capacity: ' + esc(r.capacity) + ' people</div>' : '')
          + '<p class="card-desc">' + esc(r.description || '') + '</p>'
          + (amenities.length ? '<div class="amenity-list">' + amenities.map(function(a) { return badgeHtml(a, 'teal'); }).join('') + '</div>' : '')
          + '</div><div class="card-footer">'
          + (r.availability ? badgeHtml('Available', 'green') : badgeHtml('Check availability', 'gray'))
          + '</div></div>';
      }).join(''));
    } catch (e) {
      showError(grid, 'Could not load meeting rooms.');
    }
  }

  // --- PROGRAMS ---
  async function renderPrograms() {
    var grid = $('programs-grid');
    showLoading(grid);
    try {
      var data = await api('/reading-programs');
      var programs = data.items || data.data || [];
      if (programs.length === 0) { showEmpty(grid, 'No reading programs available.'); return; }

      setContent(grid, programs.map(function(p) {
        var goals = p.goals || [];
        var goalsHtml = '';
        if (goals.length) {
          goalsHtml = '<ul style="margin-top:0.5rem;padding-left:1.25rem;font-size:0.9rem">'
            + goals.map(function(g) { return '<li>' + esc(typeof g === 'string' ? g : g.description || g.name || '') + '</li>'; }).join('')
            + '</ul>';
        }
        return '<div class="card"><div class="card-body">'
          + '<h3 class="card-title">' + esc(p.name) + '</h3>'
          + '<p class="card-desc">' + esc(truncate(p.description, 150)) + '</p>'
          + goalsHtml
          + '</div><div class="card-footer">'
          + (p.type ? badgeHtml(p.type, 'teal') : '')
          + (p.age_group ? badgeHtml(p.age_group, 'gold') : '')
          + '</div></div>';
      }).join(''));
    } catch (e) {
      showError(grid, 'Could not load reading programs.');
    }
  }

  // --- CANNABIS ---
  async function renderCannabis() {
    var strainsEl = $('cannabis-strains');
    showLoading(strainsEl);
    try {
      var data2 = await api('/cannabis/strains?per_page=12');
      var strains2 = data2.items || data2.data || [];
      if (strains2.length === 0) { showEmpty(strainsEl, 'No strains available.'); }
      else { setContent(strainsEl, strains2.map(strainCardHtml).join('')); }
    } catch (e) { showError(strainsEl, 'Could not load strains.'); }
  }

  // --- HELP ---
  function renderHelp() { /* template handles all content */ }

  // --- ABOUT ---
  function renderAbout() { /* template handles all content */ }

  // --- CONTACT ---
  async function renderContact() {
    var branchesEl = $('contact-branches');
    var form = $('contact-form');

    showLoading(branchesEl);
    try {
      var data = await api('/branches');
      var branches = Array.isArray(data) ? data : (data.data || data.items || []);
      if (branches.length === 0) { showEmpty(branchesEl); return; }

      var SHOW_INITIAL = 5;
      var branchItems = branches.map(function(b) {
        return '<div class="contact-branch-item">'
          + '<h3>' + esc(b.name) + '</h3>'
          + '<p>' + esc(b.address || '') + '</p>'
          + (b.phone ? '<p><a href="tel:' + esc(b.phone) + '">' + esc(b.phone) + '</a></p>' : '')
          + '</div>';
      });
      var html = '<h2>Our Locations</h2>'
        + branchItems.slice(0, SHOW_INITIAL).join('')
        + (branches.length > SHOW_INITIAL
          ? '<div class="contact-branches-extra" id="contact-extra" hidden>' + branchItems.slice(SHOW_INITIAL).join('') + '</div>'
            + '<button class="contact-show-all" id="contact-show-all">Show all ' + esc(branches.length) + ' locations</button>'
          : '');
      setContent(branchesEl, html);
      var showBtn = $('contact-show-all');
      if (showBtn) {
        showBtn.onclick = function() {
          $('contact-extra').hidden = false;
          showBtn.hidden = true;
        };
      }
    } catch (e) { showError(branchesEl, 'Could not load contact info.'); }

    form.onsubmit = function(e) {
      e.preventDefault();
      form.textContent = '';
      var msg = document.createElement('p');
      msg.style.cssText = 'padding:2rem;text-align:center;color:#2d6a4f;font-weight:600';
      msg.textContent = "Thank you for your message! We'll be in touch soon.";
      form.appendChild(msg);
    };
  }

  // --- Chat Panel ---
  function openChat(contextMsg) {
    var panel = $('chat-panel');
    panel.hidden = false;
    $('chat-fab').style.display = 'none';

    if (contextMsg) {
      // Add context as a system-style message
      addChatMsg('bot', "I see you're exploring our services. How can I help?");
    }

    $('chat-input').focus();
  }

  function closeChat() {
    $('chat-panel').hidden = true;
    $('chat-fab').style.display = '';
  }

  function addChatMsg(type, text) {
    var msgs = $('chat-messages');
    var div = document.createElement('div');
    div.className = 'chat-msg chat-msg-' + type;
    div.textContent = text;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
  }

  $('chat-fab').addEventListener('click', function() { openChat(); });
  $('chat-close').addEventListener('click', closeChat);

  $('chat-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    var input = $('chat-input');
    var msg = input.value.trim();
    if (!msg) return;

    addChatMsg('user', msg);
    input.value = '';

    // Show typing indicator
    var typing = document.createElement('div');
    typing.className = 'chat-msg chat-msg-typing';
    typing.textContent = 'Thinking...';
    $('chat-messages').appendChild(typing);

    try {
      var res = await fetch(API + '/library-agents/agents/ask-librarian/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg })
      });
      typing.remove();

      if (res.ok) {
        var data = await res.json();
        var reply = data.response || data.message || data.reply || 'I apologize, I had trouble processing that. Please try again or visit any branch for help.';
        addChatMsg('bot', reply);
      } else {
        addChatMsg('bot', "I'm having trouble connecting right now. Please visit any branch or call 555-0100 for immediate help.");
      }
    } catch (err) {
      typing.remove();
      addChatMsg('bot', "I'm having trouble connecting right now. Please visit any branch or call 555-0100 for immediate help.");
    }
  });

  // --- Navigation ---
  // Services dropdown
  $('services-toggle').addEventListener('click', function(e) {
    e.stopPropagation();
    $('services-dropdown').classList.toggle('open');
  });
  document.addEventListener('click', function() {
    $('services-dropdown').classList.remove('open');
  });

  // Search overlay
  $('nav-search-toggle').addEventListener('click', function() {
    var overlay = $('nav-search-overlay');
    overlay.hidden = !overlay.hidden;
    if (!overlay.hidden) $('nav-search-input').focus();
  });
  $('nav-search-close').addEventListener('click', function() {
    $('nav-search-overlay').hidden = true;
  });
  $('nav-search-form').addEventListener('submit', function(e) {
    e.preventDefault();
    var q = $('nav-search-input').value.trim();
    if (q) {
      $('nav-search-overlay').hidden = true;
      location.hash = '#/catalog?q=' + encodeURIComponent(q);
    }
  });

  // Mobile nav
  function closeMobileDrawer() {
    $('mobile-drawer').hidden = true;
  }
  $('nav-toggle').addEventListener('click', function() {
    $('mobile-drawer').hidden = false;
  });
  $('mobile-drawer-close').addEventListener('click', closeMobileDrawer);
  // Close drawer when clicking a link
  document.querySelectorAll('.mobile-drawer a').forEach(function(a) {
    a.addEventListener('click', closeMobileDrawer);
  });

  // Hero search redirect
  document.addEventListener('submit', function(e) {
    if (e.target.id === 'hero-search') {
      e.preventDefault();
      var q = $('hero-search-input').value.trim();
      if (q) location.hash = '#/catalog?q=' + encodeURIComponent(q);
    }
  });

  // --- Init ---
  if (!location.hash) location.hash = '#/';
  navigate();
})();
