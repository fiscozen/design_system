/**
 * Shared utilities for the Fiscozen Typeahead component library.
 *
 * @module @fiscozen/typeahead/common
 */

/**
 * Minimum width for the dropdown container in pixels
 */
export const MIN_WIDTH = 240;

/**
 * Nominal height of a single option element in pixels
 *
 * Sizes the viewport margin of the max height, and stands in for the rendered row height in the
 * lazy loading buffer when no option row is rendered to measure.
 */
export const OPTIONS_HEIGHT = 20;

/**
 * Default maximum height of the dropdown panel in pixels, still limited by the available space
 *
 * 10.5 backoffice rows of 36px plus the 4px top padding: the half-visible row shows that the
 * list scrolls, and the first block of 25 rows always overflows it. `floatingPanelMaxHeight`
 * replaces it.
 */
export const DEFAULT_MAX_HEIGHT = 382;

/**
 * Number of option heights to use as buffer for lazy loading
 *
 * Triggers loading of next batch before reaching absolute bottom.
 * Also used for calculating max height with viewport constraints.
 */
export const OPTIONS_BUFFER = 5;

/**
 * Calculates container width constraints based on opener position
 *
 * Ensures dropdown width matches opener while respecting viewport boundaries.
 * Uses available space on both sides to determine maximum expandable width.
 *
 * @param opener - The opener element to measure
 * @returns Object with minWidth and maxWidth in pixels
 *
 * @example
 * const { minWidth, maxWidth } = calculateContainerWidth(openerElement);
 */
export function calculateContainerWidth(opener: HTMLElement) {
  const rect = opener.getBoundingClientRect();

  const minWidth = rect.width > MIN_WIDTH ? rect.width : MIN_WIDTH;
  const spaceOnRight = window.innerWidth - (rect.right + window.scrollX);
  const spaceOnLeft = rect.left + window.scrollX;
  const maxWidth = rect.width + Math.max(spaceOnRight, spaceOnLeft);

  return {
    minWidth,
    maxWidth,
  };
}
