// Keywords to search throughout the application
// Change or add keywords here only. Tests and Page Objects read from this file.
export const keywords = {
  // Exact text (case-insensitive, extra spaces ignored)
  exact: [
    'Highland Distillery Pvt Ltd',
  ],

  // Similar or related text (punctuation, case and spacing ignored)
  similar: [
    'Highland Distillery',
    'Highland Distillery Private Limited',
    'Highland',
    'Distillery Pvt Ltd',
    'Highland Distillery Pvt. Ltd.',
  ],

  // Words typed into the app's own search boxes on very long lists (e.g. Outlet Names, 6,000+ pages).
  // One search finds matching records on every page in a single request, instead of reading
  // thousands of pages. Every exact and similar keyword above contains at least one of these words.
  searchBoxTerms: [
    'Highland',
    'Distillery',
  ],
};
