import { SiteStats } from "@/components/HomeStats";
import { BlogPost } from "@/components/HomeNews";

// TODO: replace with the GraphQL stats query and the latest blog posts [#669]
export const mockSiteStats: SiteStats = {
  users: 160310,
  institutions: 433,
  plans: 155675,
};

export const mockBlogPosts: BlogPost[] = [
  {
    title: "Reflections and Update on My Time at CDL",
    url: "https://blog.dmptool.org/2026/09/25/reflections-and-update-on-my-time-at-cdl/",
    author: "Becky Grady",
    publishedAt: "2026-09-25",
  },
  {
    title: "Guest Post: Tips for starting out as an admin of the DMP Tool",
    url: "https://blog.dmptool.org/2026/06/03/guest-post-tips-for-starting-out-as-an-admin-of-the-dmp-tool/",
    author: "Becky Grady",
    publishedAt: "2026-06-03",
  },
  {
    title: "New NSF Templates – Mirrors of the Research.gov Webform – Now Available",
    url: "https://blog.dmptool.org/2026/05/15/new-nsf-templates-mirrors-of-the-research-gov-webform-now-available/",
    author: "Becky Grady",
    publishedAt: "2026-05-15",
  },
  {
    title: "Updated NIH Data Management and Sharing Plan Now Available in the DMP Tool",
    url: "https://blog.dmptool.org/2026/04/24/updated-nih-data-management-and-sharing-plan-now-available-in-the-dmp-tool/",
    author: "Becky Grady",
    publishedAt: "2026-04-24",
  },
];
