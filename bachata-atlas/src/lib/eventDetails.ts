type EventDetails = {
  venue?: string;
  address?: string;
  ticketUrl?: string;
  sourceUrl?: string;
  checkedAt?: string;
};

const details = new Map<string, EventDetails>([
  ["thailand-latin-extravaganza-2027", {
    venue: "Hilton Bangkok Grande Asoke",
    address: "30 Sukhumvit 21 Road, Watthana, Bangkok 10110, Thailand",
    ticketUrl: "https://www.tickettailor.com/events/thailandlatinextravaganza/1982462",
    sourceUrl: "https://thailandlatinextravaganza.com/venue",
    checkedAt: "2026-12-29",
  }],
  ["big-salsa-and-bachata-festival-san-diego-2027", {
    venue: "Marriott Mission Valley",
    address: "8757 Rio San Diego Dr, San Diego, CA 92108",
    ticketUrl: "https://www.bigsalsafestival.com/san-diego#purchasesd",
    sourceUrl: "https://www.bigsalsafestival.com/san-diego",
    checkedAt: "2026-12-29",
  }],
  ["new-york-sbkz-congress-2027", {
    venue: "New York Hilton Midtown",
    address: "1335 Avenue of the Americas, New York, NY 10019",
    ticketUrl: "https://www.danceplace.com/book/it/16232",
    sourceUrl: "https://nysbkzcongress.com/faq/",
    checkedAt: "2026-12-29",
  }],
]);

export function eventDetails(slug: string, officialUrl?: string): EventDetails {
  const info = details.get(slug);
  if (!info) return {};
  const ticket = info.ticketUrl && URL.canParse(info.ticketUrl) ? new URL(info.ticketUrl) : null;
  const ticketUrl = ticket?.protocol === "https:" && ticket.href !== officialUrl
    ? ticket.href : undefined;
  return { ...info, ticketUrl };
}
