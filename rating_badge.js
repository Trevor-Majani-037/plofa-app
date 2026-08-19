/* ── Components: Rating Badge ── */
window.RatingBadge = {
  /** Return CSS class based on rating value */
  cls(rating) {
    if (rating >= 8.0) return 'rating-elite';
    if (rating >= 7.0) return 'rating-good';
    if (rating >= 6.5) return 'rating-avgh';
    if (rating >= 6.0) return 'rating-avg';
    return 'rating-poor';
  },
  /** Render a rating orb HTML string */
  html(rating, size = 'md') {
    if (!rating && rating !== 0) return '<span class="rating-orb size-' + size + ' rating-avg">—</span>';
    const cls = this.cls(rating);
    return `<span class="rating-orb size-${size} ${cls}">${(+rating).toFixed(2)}</span>`;
  },
  /** Get color hex for canvas drawing */
  color(rating) {
    if (rating >= 8.0) return 'hsl(145, 80%, 40%)';
    if (rating >= 7.0) return 'hsl(145, 60%, 45%)';
    if (rating >= 6.5) return 'hsl(60, 80%, 50%)';
    if (rating >= 6.0) return 'hsl(35, 85%, 55%)';
    return 'hsl(0, 70%, 52%)';
  }
};
