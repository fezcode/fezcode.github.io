export const AWARDS_DESCRIPTION =
  'Every year I give awards to the best things I watched, played and heard, no matter when they came out.';

export const AWARDS_IMAGE = '/images/og/awards.webp';

/** Title, description and share picture of a year. None gives a winner away. */
export function yearSeo(award) {
  const names = award.categories.map((category) => category.name.toLowerCase());
  const last = names.pop();
  const list = names.length ? `${names.join(', ')} and ${last}` : last;
  return {
    title: `Fezcode Awards ${award.year}`,
    description: `The ${list} of the year, from everything I watched, played and heard in ${award.year}.`,
    image: `/images/og/awards-${award.year}.webp`,
  };
}
