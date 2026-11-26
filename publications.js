// Edit this file to add or update papers. Newest first.
//
// type:    "conference" | "journal" | "preprint"  (used by the badge and filter)
// openalex: OpenAlex work ID used for citation counts
// citations: fallback count shown if the live lookup fails
// authors: mark yourself with a leading "*" to highlight your name
// links:   any label -> URL (slides and posters live in files/)
// image: optional local conference/journal artwork; imageAlt describes it.
// imageTone: "dark" for white artwork, "photo" for banners; omit for white panels.

const PUBLICATIONS = [
  {
    title: "Optimal Error Exponents for Composite Sequential Quantum Hypothesis Testing",
    authors: ["*Jacob Paul Simpson", "Efstratios Palias", "Sharu Theresa Jose"],
    venue: "2026 IEEE Information Theory Workshop",
    image: "images/venues/itw2026.webp",
    imageAlt: "ITW 2026 — Information Theory Workshop, Tempe, Arizona",
    location: "Tempe, Arizona, USA",
    year: 2026,
    type: "conference",
    openalex: "W7160536879",
    citations: 3,
    links: {
      arXiv: "https://arxiv.org/abs/2605.04915",
      Slides: "files/itw2026-slides.pdf",
    },
  },
  {
    title: "Sample Complexity of Composite Quantum Hypothesis Testing",
    authors: ["*Jacob Paul Simpson", "Efstratios Palias", "Sharu Theresa Jose"],
    venue: "2026 IEEE International Symposium on Information Theory",
    image: "images/venues/isit2026.webp",
    imageAlt: "ISIT 2026 conference logo",
    location: "Guangzhou, China",
    year: 2026,
    type: "conference",
    openalex: "W7124152475",
    citations: 2,
    links: {
      "IEEE Xplore": "https://ieeexplore.ieee.org/document/11654009",
      arXiv: "https://arxiv.org/abs/2601.08588",
      Slides: "files/isit2026-slides.pdf",
      Poster: "files/isit2026-poster.pdf",
    },
  },

  // Template — copy, fill in and uncomment:
  // {
  //   title: "Paper title",
  //   authors: ["*Jacob Paul Simpson", "Co-author"],
  //   venue: "Journal or conference name",
  //   location: "",
  //   year: 2027,
  //   type: "journal",
  //   openalex: "",
  //   citations: 0,
  //   links: { arXiv: "", "IEEE Xplore": "", Slides: "", Poster: "" },
  // },
];
