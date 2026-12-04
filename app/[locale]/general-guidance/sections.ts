// The text is in GeneralGuidancePage.sections.<section>; links are numbered rich text tags whose hrefs live here.
export interface GuidanceListItem {
  key: string;
  links?: Record<string, string>;
  children?: GuidanceList;
}

export interface GuidanceList {
  type: "ul" | "ol";
  items: GuidanceListItem[];
}

export type GuidanceBlock = { type: "h3" | "p"; key: string; links?: Record<string, string> } | GuidanceList;

export interface GuidanceSection {
  id: string;
  key: string;
  blocks: GuidanceBlock[];
}

export const guidanceSections: GuidanceSection[] = [
  {
    id: "introduction",
    key: "introduction",
    blocks: [
      {
        type: "h3",
        key: "sections.introduction.subheading1",
      },
      {
        type: "p",
        key: "sections.introduction.p1",
      },
      {
        type: "h3",
        key: "sections.introduction.subheading2",
      },
      {
        type: "p",
        key: "sections.introduction.p2",
        links: {
          link1:
            "https://obamawhitehouse.archives.gov/blog/2013/02/22/expanding-public-access-results-federally-funded-research",
        },
      },
      {
        type: "p",
        key: "sections.introduction.p3",
      },
      {
        type: "h3",
        key: "sections.introduction.subheading3",
      },
      {
        type: "p",
        key: "sections.introduction.p4",
      },
      {
        type: "p",
        key: "sections.introduction.p5",
      },
    ],
  },
  {
    id: "types-of-data",
    key: "typesOfData",
    blocks: [
      {
        type: "p",
        key: "sections.typesOfData.p1",
      },
      {
        type: "h3",
        key: "sections.typesOfData.subheading1",
      },
      {
        type: "p",
        key: "sections.typesOfData.p2",
      },
      {
        type: "p",
        key: "sections.typesOfData.p3",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.typesOfData.list1.i1",
          },
          {
            key: "sections.typesOfData.list1.i2",
          },
          {
            key: "sections.typesOfData.list1.i3",
          },
        ],
      },
      {
        type: "p",
        key: "sections.typesOfData.p4",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.typesOfData.list2.i1",
          },
          {
            key: "sections.typesOfData.list2.i2",
          },
          {
            key: "sections.typesOfData.list2.i3",
          },
        ],
      },
      {
        type: "p",
        key: "sections.typesOfData.p5",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.typesOfData.list3.i1",
          },
          {
            key: "sections.typesOfData.list3.i2",
          },
          {
            key: "sections.typesOfData.list3.i3",
          },
        ],
      },
      {
        type: "p",
        key: "sections.typesOfData.p6",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.typesOfData.list4.i1",
          },
          {
            key: "sections.typesOfData.list4.i2",
          },
          {
            key: "sections.typesOfData.list4.i3",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.typesOfData.subheading2",
      },
      {
        type: "p",
        key: "sections.typesOfData.p7",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.typesOfData.list5.i1",
          },
          {
            key: "sections.typesOfData.list5.i2",
          },
          {
            key: "sections.typesOfData.list5.i3",
          },
          {
            key: "sections.typesOfData.list5.i4",
          },
          {
            key: "sections.typesOfData.list5.i5",
          },
          {
            key: "sections.typesOfData.list5.i6",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.typesOfData.subheading3",
      },
      {
        type: "p",
        key: "sections.typesOfData.p8",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.typesOfData.list6.i1",
          },
          {
            key: "sections.typesOfData.list6.i2",
          },
          {
            key: "sections.typesOfData.list6.i3",
          },
        ],
      },
      {
        type: "p",
        key: "sections.typesOfData.p9",
      },
      {
        type: "h3",
        key: "sections.typesOfData.subheading4",
      },
      {
        type: "p",
        key: "sections.typesOfData.p10",
      },
      {
        type: "p",
        key: "sections.typesOfData.p11",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.typesOfData.list7.i1",
          },
          {
            key: "sections.typesOfData.list7.i2",
          },
          {
            key: "sections.typesOfData.list7.i3",
          },
          {
            key: "sections.typesOfData.list7.i4",
          },
          {
            key: "sections.typesOfData.list7.i5",
          },
        ],
      },
    ],
  },
  {
    id: "file-formats",
    key: "fileFormats",
    blocks: [
      {
        type: "p",
        key: "sections.fileFormats.p1",
      },
      {
        type: "h3",
        key: "sections.fileFormats.subheading1",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.fileFormats.list1.i1",
          },
          {
            key: "sections.fileFormats.list1.i2",
          },
          {
            key: "sections.fileFormats.list1.i3",
          },
          {
            key: "sections.fileFormats.list1.i4",
          },
          {
            key: "sections.fileFormats.list1.i5",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.fileFormats.subheading2",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.fileFormats.list2.i1",
          },
          {
            key: "sections.fileFormats.list2.i2",
          },
          {
            key: "sections.fileFormats.list2.i3",
          },
          {
            key: "sections.fileFormats.list2.i4",
          },
          {
            key: "sections.fileFormats.list2.i5",
          },
        ],
      },
      {
        type: "p",
        key: "sections.fileFormats.p2",
      },
      {
        type: "p",
        key: "sections.fileFormats.p3",
        links: {
          link1: "https://www.ukdataservice.ac.uk/manage-data/format/recommended-formats",
        },
      },
      {
        type: "h3",
        key: "sections.fileFormats.subheading3",
      },
      {
        type: "p",
        key: "sections.fileFormats.p4",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.fileFormats.list3.i1",
          },
          {
            key: "sections.fileFormats.list3.i2",
          },
          {
            key: "sections.fileFormats.list3.i3",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.fileFormats.subheading4",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.fileFormats.list4.i1",
          },
          {
            key: "sections.fileFormats.list4.i2",
          },
        ],
      },
    ],
  },
  {
    id: "organizing-files",
    key: "organizingFiles",
    blocks: [
      {
        type: "h3",
        key: "sections.organizingFiles.subheading1",
      },
      {
        type: "p",
        key: "sections.organizingFiles.p1",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.organizingFiles.list1.i1",
          },
          {
            key: "sections.organizingFiles.list1.i2",
          },
          {
            key: "sections.organizingFiles.list1.i3",
          },
        ],
      },
      {
        type: "p",
        key: "sections.organizingFiles.p2",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.organizingFiles.list2.i1",
          },
          {
            key: "sections.organizingFiles.list2.i2",
          },
          {
            key: "sections.organizingFiles.list2.i3",
          },
          {
            key: "sections.organizingFiles.list2.i4",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.organizingFiles.subheading2",
      },
      {
        type: "p",
        key: "sections.organizingFiles.p3",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.organizingFiles.list3.i1",
            links: {
              link1: "http://www.bulkrenameutility.co.uk/Main_Intro.php",
            },
          },
          {
            key: "sections.organizingFiles.list3.i2",
            links: {
              link1: "https://renamer.com/",
            },
          },
          {
            key: "sections.organizingFiles.list3.i3",
            links: {
              link1: "http://www.powersurgepub.com/products/psrenamer/index.html",
            },
          },
        ],
      },
    ],
  },
  {
    id: "metadata-data-documentation",
    key: "metadataDataDocumentation",
    blocks: [
      {
        type: "h3",
        key: "sections.metadataDataDocumentation.subheading1",
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p1",
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p2",
      },
      {
        type: "h3",
        key: "sections.metadataDataDocumentation.subheading2",
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p3",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.metadataDataDocumentation.list1.i1",
          },
          {
            key: "sections.metadataDataDocumentation.list1.i2",
          },
          {
            key: "sections.metadataDataDocumentation.list1.i3",
          },
          {
            key: "sections.metadataDataDocumentation.list1.i4",
          },
          {
            key: "sections.metadataDataDocumentation.list1.i5",
          },
          {
            key: "sections.metadataDataDocumentation.list1.i6",
          },
          {
            key: "sections.metadataDataDocumentation.list1.i7",
          },
        ],
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p4",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.metadataDataDocumentation.list2.i1",
          },
          {
            key: "sections.metadataDataDocumentation.list2.i2",
          },
          {
            key: "sections.metadataDataDocumentation.list2.i3",
          },
          {
            key: "sections.metadataDataDocumentation.list2.i4",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.metadataDataDocumentation.subheading3",
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p5",
        links: {
          link1: "https://schema.datacite.org/",
        },
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p6",
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p7",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.metadataDataDocumentation.list3.i1",
          },
          {
            key: "sections.metadataDataDocumentation.list3.i2",
          },
          {
            key: "sections.metadataDataDocumentation.list3.i3",
          },
          {
            key: "sections.metadataDataDocumentation.list3.i4",
          },
          {
            key: "sections.metadataDataDocumentation.list3.i5",
          },
          {
            key: "sections.metadataDataDocumentation.list3.i6",
          },
          {
            key: "sections.metadataDataDocumentation.list3.i7",
          },
          {
            key: "sections.metadataDataDocumentation.list3.i8",
          },
        ],
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p8",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.metadataDataDocumentation.list4.i1",
          },
          {
            key: "sections.metadataDataDocumentation.list4.i2",
          },
          {
            key: "sections.metadataDataDocumentation.list4.i3",
          },
          {
            key: "sections.metadataDataDocumentation.list4.i4",
          },
          {
            key: "sections.metadataDataDocumentation.list4.i5",
          },
        ],
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p9",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.metadataDataDocumentation.list5.i1",
          },
          {
            key: "sections.metadataDataDocumentation.list5.i2",
          },
          {
            key: "sections.metadataDataDocumentation.list5.i3",
          },
          {
            key: "sections.metadataDataDocumentation.list5.i4",
          },
          {
            key: "sections.metadataDataDocumentation.list5.i5",
          },
          {
            key: "sections.metadataDataDocumentation.list5.i6",
          },
        ],
      },
      {
        type: "p",
        key: "sections.metadataDataDocumentation.p10",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.metadataDataDocumentation.list6.i1",
          },
          {
            key: "sections.metadataDataDocumentation.list6.i2",
          },
        ],
      },
    ],
  },
  {
    id: "persistent-identifiers",
    key: "persistentIdentifiers",
    blocks: [
      {
        type: "p",
        key: "sections.persistentIdentifiers.p1",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.persistentIdentifiers.list1.i1",
          },
          {
            key: "sections.persistentIdentifiers.list1.i2",
          },
          {
            key: "sections.persistentIdentifiers.list1.i3",
          },
        ],
      },
      {
        type: "p",
        key: "sections.persistentIdentifiers.p2",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.persistentIdentifiers.list2.i1",
            links: {
              link1: "http://n2t.net/e/ark_ids.html",
            },
          },
          {
            key: "sections.persistentIdentifiers.list2.i2",
            links: {
              link1: "http://www.doi.org/",
            },
          },
          {
            key: "sections.persistentIdentifiers.list2.i3",
            links: {
              link1: "http://www.handle.net/",
            },
          },
          {
            key: "sections.persistentIdentifiers.list2.i4",
            links: {
              link1: "https://iupac.org/who-we-are/divisions/division-details/inchi/",
            },
          },
          {
            key: "sections.persistentIdentifiers.list2.i5",
            links: {
              link1: "https://en.wikipedia.org/wiki/LSID",
            },
          },
          {
            key: "sections.persistentIdentifiers.list2.i6",
            links: {
              link1: "https://www.ncbi.nlm.nih.gov/Sequin/acc.html",
            },
          },
          {
            key: "sections.persistentIdentifiers.list2.i7",
          },
          {
            key: "sections.persistentIdentifiers.list2.i8",
            links: {
              link1: "https://archive.org/services/purl/",
            },
          },
          {
            key: "sections.persistentIdentifiers.list2.i9",
          },
          {
            key: "sections.persistentIdentifiers.list2.i10",
          },
        ],
      },
    ],
  },
  {
    id: "security-and-storage",
    key: "securityAndStorage",
    blocks: [
      {
        type: "h3",
        key: "sections.securityAndStorage.subheading1",
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p1",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.securityAndStorage.list1.i1",
            children: {
              type: "ul",
              items: [
                {
                  key: "sections.securityAndStorage.list1.i1Items.i1",
                },
                {
                  key: "sections.securityAndStorage.list1.i1Items.i2",
                },
              ],
            },
          },
          {
            key: "sections.securityAndStorage.list1.i2",
            children: {
              type: "ul",
              items: [
                {
                  key: "sections.securityAndStorage.list1.i2Items.i1",
                },
                {
                  key: "sections.securityAndStorage.list1.i2Items.i2",
                },
              ],
            },
          },
          {
            key: "sections.securityAndStorage.list1.i3",
            children: {
              type: "ul",
              items: [
                {
                  key: "sections.securityAndStorage.list1.i3Items.i1",
                },
                {
                  key: "sections.securityAndStorage.list1.i3Items.i2",
                },
                {
                  key: "sections.securityAndStorage.list1.i3Items.i3",
                },
                {
                  key: "sections.securityAndStorage.list1.i3Items.i4",
                },
              ],
            },
          },
        ],
      },
      {
        type: "h3",
        key: "sections.securityAndStorage.subheading2",
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p2",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.securityAndStorage.list2.i1",
          },
          {
            key: "sections.securityAndStorage.list2.i2",
          },
          {
            key: "sections.securityAndStorage.list2.i3",
          },
        ],
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p3",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.securityAndStorage.list3.i1",
          },
          {
            key: "sections.securityAndStorage.list3.i2",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.securityAndStorage.subheading3",
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p4",
        links: {
          link1: "https://www.ukdataservice.ac.uk/manage-data/store",
        },
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p5",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.securityAndStorage.list4.i1",
          },
          {
            key: "sections.securityAndStorage.list4.i2",
          },
        ],
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p6",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.securityAndStorage.list5.i1",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.securityAndStorage.subheading4",
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p7",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.securityAndStorage.list6.i1",
          },
        ],
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p8",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.securityAndStorage.list7.i1",
          },
        ],
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p9",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.securityAndStorage.list8.i1",
          },
        ],
      },
      {
        type: "p",
        key: "sections.securityAndStorage.p10",
      },
    ],
  },
  {
    id: "sharing-and-archiving",
    key: "sharingAndArchiving",
    blocks: [
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading1",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.sharingAndArchiving.list1.i1",
          },
          {
            key: "sections.sharingAndArchiving.list1.i2",
          },
          {
            key: "sections.sharingAndArchiving.list1.i3",
          },
          {
            key: "sections.sharingAndArchiving.list1.i4",
          },
          {
            key: "sections.sharingAndArchiving.list1.i5",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading2",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.sharingAndArchiving.list2.i1",
          },
          {
            key: "sections.sharingAndArchiving.list2.i2",
          },
          {
            key: "sections.sharingAndArchiving.list2.i3",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading3",
        links: {
          link1: "https://researchdata.org/sharing-and-publishing/",
        },
      },
      {
        type: "p",
        key: "sections.sharingAndArchiving.p1",
      },
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading4",
      },
      {
        type: "p",
        key: "sections.sharingAndArchiving.p2",
      },
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading5",
      },
      {
        type: "p",
        key: "sections.sharingAndArchiving.p3",
      },
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading6",
      },
      {
        type: "p",
        key: "sections.sharingAndArchiving.p4",
      },
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading7",
      },
      {
        type: "p",
        key: "sections.sharingAndArchiving.p5",
      },
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading8",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.sharingAndArchiving.list3.i1",
          },
          {
            key: "sections.sharingAndArchiving.list3.i2",
          },
          {
            key: "sections.sharingAndArchiving.list3.i3",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.sharingAndArchiving.subheading9",
      },
      {
        type: "p",
        key: "sections.sharingAndArchiving.p6",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.sharingAndArchiving.list4.i1",
          },
          {
            key: "sections.sharingAndArchiving.list4.i2",
            links: {
              link1: "https://datadryad.org/stash",
            },
          },
        ],
      },
      {
        type: "p",
        key: "sections.sharingAndArchiving.p7",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.sharingAndArchiving.list5.i1",
            links: {
              link1: "https://www.re3data.org/",
            },
          },
          {
            key: "sections.sharingAndArchiving.list5.i2",
            links: {
              link1: "http://oad.simmons.edu/oadwiki/Data_repositories",
            },
          },
          {
            key: "sections.sharingAndArchiving.list5.i3",
            links: {
              link1: "https://fairsharing.org/",
            },
          },
        ],
      },
    ],
  },
  {
    id: "citing-data",
    key: "citingData",
    blocks: [
      {
        type: "p",
        key: "sections.citingData.p1",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.citingData.list1.i1",
          },
          {
            key: "sections.citingData.list1.i2",
          },
          {
            key: "sections.citingData.list1.i3",
          },
        ],
      },
      {
        type: "h3",
        key: "sections.citingData.subheading1",
      },
      {
        type: "p",
        key: "sections.citingData.p2",
        links: {
          link1: "https://www.force11.org/datacitationprinciples",
          link2: "https://schema.datacite.org/",
        },
      },
      {
        type: "p",
        key: "sections.citingData.p3",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.citingData.list2.i1",
            children: {
              type: "ul",
              items: [
                {
                  key: "sections.citingData.list2.i1Items.i1",
                },
                {
                  key: "sections.citingData.list2.i1Items.i2",
                },
                {
                  key: "sections.citingData.list2.i1Items.i3",
                },
                {
                  key: "sections.citingData.list2.i1Items.i4",
                },
                {
                  key: "sections.citingData.list2.i1Items.i5",
                },
              ],
            },
          },
          {
            key: "sections.citingData.list2.i2",
            links: {
              link1: "http://www.loc.gov/catdir/cpso/roman.html",
            },
          },
        ],
      },
      {
        type: "p",
        key: "sections.citingData.p4",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.citingData.list3.i1",
            children: {
              type: "ul",
              items: [
                {
                  key: "sections.citingData.list3.i1Items.i1",
                },
                {
                  key: "sections.citingData.list3.i1Items.i2",
                },
                {
                  key: "sections.citingData.list3.i1Items.i3",
                },
                {
                  key: "sections.citingData.list3.i1Items.i4",
                },
                {
                  key: "sections.citingData.list3.i1Items.i5",
                },
              ],
            },
          },
        ],
      },
      {
        type: "p",
        key: "sections.citingData.p5",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.citingData.list4.i1",
          },
          {
            key: "sections.citingData.list4.i2",
          },
          {
            key: "sections.citingData.list4.i3",
          },
          {
            key: "sections.citingData.list4.i4",
          },
          {
            key: "sections.citingData.list4.i5",
          },
          {
            key: "sections.citingData.list4.i6",
          },
        ],
      },
    ],
  },
  {
    id: "copyright-and-privacy",
    key: "copyrightAndPrivacy",
    blocks: [
      {
        type: "h3",
        key: "sections.copyrightAndPrivacy.subheading1",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.copyrightAndPrivacy.list1.i1",
          },
          {
            key: "sections.copyrightAndPrivacy.list1.i2",
          },
          {
            key: "sections.copyrightAndPrivacy.list1.i3",
            links: {
              link1: "https://creativecommons.org/choose/zero/",
            },
          },
        ],
      },
      {
        type: "h3",
        key: "sections.copyrightAndPrivacy.subheading2",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.copyrightAndPrivacy.list2.i1",
          },
          {
            key: "sections.copyrightAndPrivacy.list2.i2",
          },
        ],
      },
      {
        type: "p",
        key: "sections.copyrightAndPrivacy.p1",
      },
      {
        type: "p",
        key: "sections.copyrightAndPrivacy.p2",
        links: {
          link1: "https://www.icpsr.umich.edu/files/ICPSR/access/dataprep.pdf",
        },
      },
      {
        type: "h3",
        key: "sections.copyrightAndPrivacy.subheading3",
      },
      {
        type: "p",
        key: "sections.copyrightAndPrivacy.p3",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.copyrightAndPrivacy.list3.i1",
          },
          {
            key: "sections.copyrightAndPrivacy.list3.i2",
            links: {
              link1: "https://www.icpsr.umich.edu/icpsrweb/content/deposit/guide/chapter5.html",
            },
          },
          {
            key: "sections.copyrightAndPrivacy.list3.i3",
            links: {
              link1: "http://policy.ucop.edu/doc/2500499/ProtectnHumanSubj",
            },
          },
          {
            key: "sections.copyrightAndPrivacy.list3.i4",
            links: {
              link1: "https://www.hhs.gov/hipaa/for-professionals/special-topics/research/index.html",
            },
          },
        ],
      },
      {
        type: "p",
        key: "sections.copyrightAndPrivacy.p4",
      },
      {
        type: "ul",
        items: [
          {
            key: "sections.copyrightAndPrivacy.list4.i1",
          },
          {
            key: "sections.copyrightAndPrivacy.list4.i2",
          },
          {
            key: "sections.copyrightAndPrivacy.list4.i3",
            links: {
              link1: "https://www.icpsr.umich.edu/files/DSDR/04701-User_agreement.pdf",
              link2: "https://www.icpsr.umich.edu/icpsrweb/content/ICPSR/access/restricted/index.html",
            },
          },
        ],
      },
    ],
  },
];
