// Work shown in the home page carousel and on /portfolio, in display order.
// Images are in public/portfolio, with -sm and -lg versions made by scripts/convert-portfolio.mjs.

export type PortfolioProject = {
  name: string;
  category: string;
  image: string;
  url?: string;
  description?: string;
};

export const PORTFOLIO: PortfolioProject[] = [
  { name: "First Class Agency", category: "TikTok creator agency", image: "/portfolio/first-class-agency.png" },
  { name: "TikUp", category: "TikTok Live effects", image: "/portfolio/tikup.png" },
  { name: "bricks.com", category: "Recruitment and payroll", image: "/portfolio/bricks.png" },
  { name: "Oak Shore", category: "Website", image: "/portfolio/oak-shore.png" },
  { name: "Last Chad Standing", category: "Game", image: "/portfolio/last-chad-standing.png", url: "https://lastchadstanding.com" },
  { name: "holder.chat", category: "Encrypted messaging", image: "/portfolio/holder-chat.png" },
  { name: "Scams and E-Crimes Commission", category: "Crime registry", image: "/portfolio/sec-digital.png", url: "https://sec.digital" },
  { name: "DeLabs", category: "Website", image: "/portfolio/delabs-uk.png" },
  { name: "The Ponzi", category: "News", image: "/portfolio/the-ponzi.png" },
  { name: "DHBScan", category: "Token tracker", image: "/portfolio/dhbscan.png" },
  { name: "DHB Docs", category: "Documentation", image: "/portfolio/dhb-docs.png" },
  { name: "Arvox Agency", category: "Website", image: "/portfolio/arvox-agency.png" },
  { name: "DeHub Network", category: "Website", image: "/portfolio/dehub-network.png" },
  { name: "DeHub", category: "Social app", image: "/portfolio/dehub.png", url: "https://dehub.io" },
  {
    name: "Highwood Village",
    category: "Property development",
    image: "/portfolio/highwood-village.png",
    url: "https://www.berkeleygroup.co.uk/developments/west-sussex/horsham/highwood-village",
  },
  {
    name: "Bupa Care",
    category: "Care home",
    image: "/portfolio/bupa-care.png",
    url: "https://www.bupa.co.uk/care-services/care-homes/ashley-park-surrey",
  },
  { name: "Anchor", category: "Housing and care", image: "/portfolio/anchor.png" },
  { name: "Aramark", category: "Food and facilities", image: "/portfolio/aramark.png" },
  { name: "Compass Group", category: "Food services", image: "/portfolio/compass-group.png" },
  { name: "Greene King", category: "Pubs", image: "/portfolio/greene-king.png" },
  { name: "P&G", category: "Household products", image: "/portfolio/pg.png" },
  { name: "Sodexo", category: "Food and facilities", image: "/portfolio/sodexo.png" },
  {
    name: "Life Brownie",
    category: "Artisan Brownies",
    image: "/portfolio/life-brownie.png",
    url: "https://lifebrownie.com",
    description: "Life Brownie — artisan brownie brand with signature tins including The Trifecta, Blonde Bombshell and The Original.",
  },
  { name: "Anna's Bees", category: "Organic honey and beeswax", image: "/portfolio/annas-bees.png" },
  { name: "DMB Scaffolding", category: "Scaffolding", image: "/portfolio/dmb-scaffolding.png" },
  { name: "Wayne Sherlock Plastering", category: "Plastering contractor", image: "/portfolio/wayne-sherlock.png" },
];
