export interface EditorialBoardMember {
  /** Key of the member's title in EditorialBoardPage.members */
  id: string;
  name: string;
  /** File name in the CDN assets folder. S3 keys are case-sensitive */
  photo: string;
}

export const editorialBoardMembers: EditorialBoardMember[] = [
  { id: "barnes", name: "Heather L Barnes, PhD", photo: "HeatherBarnes.jpg" },
  { id: "bhardwaj", name: "Raj Kumar Bhardwaj, PhD", photo: "Raj_Kumar_Bhardwaj.jpg" },
  { id: "curty", name: "Renata G. Curty, PhD", photo: "Renata_Curty.JPG" },
  { id: "doty", name: "Jennifer Doty", photo: "doty-jen-resized.jpg" },
  { id: "exner", name: "Nina Exner, PhD", photo: "ExnerHeadshot.JPG" },
  { id: "gunia", name: "Betsy Gunia", photo: "gunia.jpg" },
  { id: "hermer", name: "Janice Hermer", photo: "jhermer.jpg" },
  { id: "odonnell", name: "Megan O'Donnell", photo: "Megan_O_Donnell.jpg" },
  { id: "otsuji", name: "Reid Otsuji", photo: "rotsuji-portrait.jpg" },
  { id: "ratajeski", name: "Melissa Ratajeski", photo: "ratajeski.jpg" },
  { id: "ruhs", name: "Nick Ruhs PhD", photo: "Nick_Ruhs.jpg" },
  { id: "sackmann", name: "Anna Sackmann", photo: "Sackmann_Anna_hr.jpg" },
  { id: "wham", name: "Briana Wham", photo: "wham.jpg" },
];
