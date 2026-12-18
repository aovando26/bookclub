/**
 * CHIPMUNKS BOOK CLUB — CONTENT & CATALOG DATA
 * ---------------------------------------------------------------------------
 * Update this single file whenever the club chooses a new book, updates the
 * reading schedule, adds books to Previous Reads, or connects a backend
 * endpoint for the Contact Us form.
 *
 * Cover images live in `assets/covers/`. Replace or add image files there
 * and update the `cover` path below.
 */

window.BOOK_CLUB_DATA = {
  club: {
    name: "Chipmunks Book Club",
    tagline: "A Contemporary Reading Salon",
    heroHeadline: "Slow reading, shared aloud.",
    heroDescription:
      "An independent monthly book club devoted to literary fiction, speculative worlds, and unhurried conversation. One remarkable book each month—read at your own rhythm, discussed together in good company.",
    foundedYear: 2025,
    editionsRead: 14,
    city: "Brooklyn & Online",
    email: "hello@chipmunksbookclub.org",
    socials: [
      { label: "Instagram", href: "#instagram", handle: "@chipmunksbookclub" },
      { label: "Goodreads", href: "#goodreads", handle: "Chipmunks Book Club" },
      { label: "Substack", href: "#substack", handle: "Monthly Notes" },
    ],
  },

  contact: {
    // Set this to your backend API URL or form service endpoint (e.g., Formspree / custom API)
    // when ready to accept live submissions. Leave empty while no backend is connected.
    endpoint: "",
    heading: "Contact Us",
    eyebrow: "Get in Touch",
    intro:
      "Have a book you’d love the club to consider, a question about our upcoming discussion, or a note for the organizers? Write to us below and we’ll reply as soon as we can.",
    location: "Brooklyn & Online",
    cadence: "Next gathering date TBD",
  },

  currentRead: {
    id: "electric-shamans",
    month: "Current Club Selection",
    title: "Electric Shamans at the Festival of the Sun",
    author: "Mónica Ojeda",
    cover: "assets/covers/electric-shamans.jpg",
    coverAlt: "Book cover of Electric Shamans at the Festival of the Sun by Mónica Ojeda",
    accentColor: "#A33D29",
    genre: "Literary Fiction",
    pages: 272,
    publisher: "Coffee House Press",
    publishedYear: 2025,
    readingTime: "~5.5 hours",
    rating: "4.7",
    epigraph:
      "“Up in the mountain air, music stops being something you hear and becomes weather inside the body.”",
    summary:
      "Set high in the Ecuadorian Andes during a scorching, ecstatic volcanic music festival, Mónica Ojeda’s electrifying novel (translated by Sarah Booker) follows two young women—Noa and Nicole—drawn toward noise, myth, and reckoning. Told through a hypnotic chorus of voices, the novel braids ancestral folklore, grief, friendship, and sound into an unforgettable ascent into the mountains.",
    curatorNote:
      "We chose Electric Shamans at the Festival of the Sun for its daring polyphonic structure and incandescent prose. Ojeda writes with fierce sensory precision, blending Andean mythos, contemporary youth culture, and literary intensity that rewards slow, shared reading.",
    discussion: {
      date: "TBD",
      shortDate: "TBD",
      time: "TBD",
      location: "Brooklyn & Online",
      host: "Hosted by Hannah & Dev",
      note: "Date and time to be announced soon—partial readers are always welcome.",
    },
    schedule: [
      {
        id: "week-1",
        week: "Week 01",
        dates: "Part I · Self-paced",
        pages: "pp. 1 – 68",
        chapters: "Ascent to the Volcano",
        prompt: "Notice how Ojeda layers multiple voices to establish the pulse and atmosphere of the festival.",
      },
      {
        id: "week-2",
        week: "Week 02",
        dates: "Part II · Self-paced",
        pages: "pp. 69 – 136",
        chapters: "Songs of the Cordillera",
        prompt: "How do memory, music, and landscape intertwine in Noa’s search for her father?",
      },
      {
        id: "week-3",
        week: "Week 03",
        dates: "Part III · Self-paced",
        pages: "pp. 137 – 204",
        chapters: "Nocturne & Myth",
        prompt: "What role do ancestral stories and the volcanic terrain play as active forces in the narrative?",
      },
      {
        id: "week-4",
        week: "Week 04",
        dates: "Part IV · Self-paced",
        pages: "pp. 205 – 272",
        chapters: "The Festival of the Sun",
        prompt: "Bring one underlined passage or voice that lingered with you to our upcoming salon discussion.",
      },
    ],
  },

  previousReads: [
    {
      id: "children-of-time",
      issue: "No. 13",
      monthRead: "November 2026",
      title: "Children of Time",
      author: "Adrian Tchaikovsky",
      cover: "assets/covers/children-of-time.jpg",
      coverAlt: "Book cover of Children of Time by Adrian Tchaikovsky",
      genre: "Science Fiction",
      pages: 608,
      rating: "4.8",
      shortDescription:
        "Across millennia, the last ark ship of humanity approaches a terraformed green world—only to find an unexpected civilization already rising.",
      fullDescription:
        "Adrian Tchaikovsky’s sweeping evolutionary epic alternates between the fragile politics of a dying human starship and generations of Portia spiders ascending from instinct to starfaring intelligence.",
      favoriteQuote:
        "“Understanding is not the erasure of difference, but the bridge built carefully across it.”",
      clubTakeaway:
        "A club triumph—even members who rarely read hard sci-fi fell completely in love with Portia, Bianca, and the breathtaking final chapters.",
      discussionPrompts: [
        "How did Tchaikovsky make an alien evolutionary perspective feel genuinely empathetic?",
        "Which parallels between the Gilgamesh crew and the spider civilization struck you most?",
      ],
    },
    {
      id: "half-blood-prince",
      issue: "No. 12",
      monthRead: "October 2026",
      title: "Harry Potter and the Half-Blood Prince",
      author: "J.K. Rowling",
      cover: "assets/covers/half-blood-prince.jpg",
      coverAlt: "Book cover of Harry Potter and the Half-Blood Prince by J.K. Rowling",
      genre: "Fantasy",
      pages: 652,
      rating: "4.9",
      shortDescription:
        "As darkness closes in on the wizarding world, an annotated old Potions textbook and hidden memories inside the Pensieve reveal Voldemort’s past.",
      fullDescription:
        "Balancing boarding-school warmth with mounting dread, the sixth installment deepens the saga’s tragedy through Dumbledore’s private lessons, moral ambiguity, and an unforgettable climax at the Astronomy Tower.",
      favoriteQuote:
        "“It is the unknown we fear when we look upon death and darkness, nothing more.”",
      clubTakeaway:
        "Our cozy autumn reread! Returning to the Pensieve chapters as adult readers uncovered so many subtle structural clues we missed years ago.",
      discussionPrompts: [
        "How does the annotated Potions book function as a foil to Dumbledore’s memory lessons?",
        "Why does this volume strike such a memorable balance between teen comedy and genuine foreboding?",
      ],
    },
    {
      id: "fourth-wing",
      issue: "No. 11",
      monthRead: "September 2026",
      title: "Fourth Wing",
      author: "Rebecca Yarros",
      cover: "assets/covers/fourth-wing.jpg",
      coverAlt: "Book cover of Fourth Wing by Rebecca Yarros",
      genre: "Fantasy",
      pages: 528,
      rating: "4.6",
      shortDescription:
        "Expected to live a quiet life among the scribes, Violet Sorrengail is thrust into the deadly Basgiath War College to bond with a dragon—or die trying.",
      fullDescription:
        "Propulsive, high-stakes, and fiercely entertaining, Rebecca Yarros builds a cutthroat academy of dragon riders, shifting political secrets, and sharp-edged alliances that kept our group turning pages past midnight.",
      favoriteQuote:
        "“A dragon without its rider is a tragedy. A rider without their dragon is dead.”",
      clubTakeaway:
        "Our fastest group read of the year! Everyone arrived with dog-eared pages, favorite Tairn quotes, and wild theories for the rest of the Empyrean series.",
      discussionPrompts: [
        "How does Violet’s background in the Scribe Quadrant become her greatest survival asset?",
        "Which moment at Basgiath shifted the story from academy rivalry into a wider political conflict?",
      ],
    },
    {
      id: "piranesi",
      issue: "No. 10",
      monthRead: "August 2026",
      title: "Piranesi",
      author: "Susanna Clarke",
      cover: "assets/covers/piranesi.jpg",
      coverAlt: "Book cover of Piranesi by Susanna Clarke",
      genre: "Speculative Literary Fantasy",
      pages: 272,
      rating: "4.9",
      shortDescription:
        "Inside an infinite labyrinth of classical halls and rising indoor tides, a meticulous journal-keeper uncovers chalked traces of a hidden truth.",
      fullDescription:
        "Winner of the Women’s Prize for Fiction, Susanna Clarke constructs a luminous, uncanny mystery of marble statues, ocean vestibules, and quiet wonder that gradually unfolds into a gripping psychological revelation.",
      favoriteQuote:
        "“The Beauty of the House is immeasurable; its Kindness infinite.”",
      clubTakeaway:
        "Unanimously adored for its gentleness and architectural imagination—everyone wanted to revisit Piranesi’s earliest journal entries knowing how it ends.",
      discussionPrompts: [
        "How does Piranesi’s reverent voice shape our first impression of the House and the Other?",
        "Which early clue in the journals first made you question the nature of his world?",
      ],
    },
    {
      id: "babel",
      issue: "No. 09",
      monthRead: "July 2026",
      title: "Babel",
      author: "R.F. Kuang",
      cover: "assets/covers/babel.jpg",
      coverAlt: "Book cover of Babel by R.F. Kuang",
      genre: "Dark Academia Fantasy",
      pages: 560,
      rating: "4.8",
      shortDescription:
        "In an alternate 1830s Oxford, a silver-working translation institute powers the British Empire—until four scholars confront the true cost of their craft.",
      fullDescription:
        "Blending lush university atmosphere, etymological magic, and fierce historical critique, R.F. Kuang follows Robin Swift and his cohort inside the Royal Institute of Translation as loyalty, language, and revolution collide.",
      favoriteQuote:
        "“Translation means doing violence upon the original, means warping and distorting it for foreign, unintended eyes.”",
      clubTakeaway:
        "A powerhouse summer discussion—members loved the footnotes, the intricate silver-bar magic system, and the unforgettable dynamics among Robin, Ramy, Victoire, and Letty.",
      discussionPrompts: [
        "How does Babel’s silver-working magic turn translation itself into a metaphor for power?",
        "At what point in the novel did you feel the cohort’s choices became irreversible?",
      ],
    },
    {
      id: "fifth-season",
      issue: "No. 08",
      monthRead: "June 2026",
      title: "The Fifth Season",
      author: "N.K. Jemisin",
      cover: "assets/covers/fifth-season.jpg",
      coverAlt: "Book cover of The Fifth Season by N.K. Jemisin",
      genre: "Speculative Science Fantasy",
      pages: 512,
      rating: "4.9",
      shortDescription:
        "On a tectonically unstable supercontinent gripped by an apocalyptic ash winter, three women with forbidden earth-shaping power cross a fractured world.",
      fullDescription:
        "Winner of the Hugo Award, N.K. Jemisin crafts one of modern speculative fiction’s boldest feats of world-building and narrative architecture—braiding geology, empire, survival, and fierce maternal determination.",
      favoriteQuote:
        "“Let’s start with the end of the world, why don’t we? Get it over with and move on to more interesting things.”",
      clubTakeaway:
        "Easily one of the most admired structures we’ve ever read—once the three narrative threads clicked into place, the whole room gasped.",
      discussionPrompts: [
        "How did Jemisin’s use of second-person narration deepen your connection to Essun?",
        "How does the Stillness’s geologic violence shape its institutions, caste systems, and folklore?",
      ],
    },
  ],

  ethos: [
    {
      number: "01",
      title: "One Curated Edition",
      description:
        "Every month we choose a single book with staying power—crossing literary fiction, speculative epics, and beloved worlds worth lingering over.",
    },
    {
      number: "02",
      title: "Unhurried Rhythm",
      description:
        "Follow our gentle four-week reading checkpoints or read in one rainy weekend. Come whether you finished every page or are halfway through.",
    },
    {
      number: "03",
      title: "Warm Conversation",
      description:
        "We gather in person in Brooklyn and simultaneously online, trading underlined passages, tea, and unexpected perspectives.",
    },
  ],
};
