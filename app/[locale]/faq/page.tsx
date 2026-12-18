import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";
import ExternalLink from "@/components/ExternalLink";
import FaqQuestion, { FaqQuestionGroup } from "./FaqQuestion";

// Utils and other
import { Link } from "@/i18n/routing";
import { routePath } from "@/utils/routes";
import styles from "./faq.module.scss";

type ListItem = string | { key: string; items: string[] };
type AnswerBlock = { paragraph: string } | { list: ListItem[] };

interface FaqGroup {
  key: string;
  questions: { key: string; answer: AnswerBlock[] }[];
}

const p = (key: string): AnswerBlock => ({ paragraph: key });
const ol = (...items: ListItem[]): AnswerBlock => ({ list: items });

// Question order and answer structure; the text is in FaqPage.groups.<group>.questions.<question>
const faqGroups: FaqGroup[] = [
  {
    key: "about",
    questions: [
      { key: "whatIsDmsp", answer: [p("p1"), p("p2"), p("p3")] },
      { key: "whatCanIDo", answer: [p("p1")] },
      { key: "cost", answer: [p("p1"), p("p2")] },
      { key: "whoCanUse", answer: [p("p1"), p("p2")] },
      { key: "howToParticipate", answer: [p("p1"), p("p2")] },
      { key: "benefits", answer: [p("p1"), p("p2")] },
      { key: "funders", answer: [p("p1"), p("p2")] },
      { key: "ownership", answer: [p("p1"), p("p2")] },
      { key: "notifications", answer: [p("p1")] },
    ],
  },
  {
    key: "researchers",
    questions: [
      { key: "funderRequirements", answer: [p("p1")] },
      { key: "examples", answer: [p("p1"), p("p2")] },
      { key: "sampleVsPublic", answer: [p("p1")] },
      { key: "visibility", answer: [p("p1"), ol("private", "organization", "public")] },
      { key: "deleteTestPlan", answer: [p("p1"), ol("login", "markTest", "remove")] },
      { key: "retention", answer: [p("p1")] },
      { key: "moveInstitution", answer: [p("p1")] },
      { key: "localHelp", answer: [p("p1")] },
      { key: "collaborator", answer: [p("p1"), p("p2")] },
      { key: "requestFeedback", answer: [p("p1"), p("p2")] },
    ],
  },
  {
    key: "administrators",
    questions: [
      {
        key: "customizing",
        answer: [
          p("p1"),
          ol(
            { key: "setup", items: ["shibboleth", "adminPrivileges", "orgProfile", "feedback", "usage"] },
            "guidance",
            "customizeTemplates",
            "createTemplates",
            "dmpIds",
          ),
        ],
      },
      { key: "othersTemplates", answer: [p("p1"), p("p2")] },
      { key: "deleteTestTemplate", answer: [p("p1")] },
      { key: "guidanceThemes", answer: [p("p1"), ol("group", "create", "publish"), p("p2")] },
    ],
  },
];

const ADMIN_HELP_URL = "https://github.com/cdluc3/dmptool/wiki/Help-for-Administrators";

const richLinks = {
  nih: (chunks: React.ReactNode) => (
    <ExternalLink href="https://grants.nih.gov/grants/guide/notice-files/NOT-OD-21-013.html">{chunks}</ExternalLink>
  ),
  nsf: (chunks: React.ReactNode) => (
    <ExternalLink href="https://www.nsf.gov/pubs/2019/nsf19069/nsf19069.jsp">{chunks}</ExternalLink>
  ),
  adminWiki: (chunks: React.ReactNode) => <ExternalLink href={ADMIN_HELP_URL}>{chunks}</ExternalLink>,
  about: (chunks: React.ReactNode) => <Link href={routePath("app.about")}>{chunks}</Link>,
  contact: (chunks: React.ReactNode) => <Link href={routePath("app.contact")}>{chunks}</Link>,
  terms: (chunks: React.ReactNode) => <Link href={routePath("app.terms")}>{chunks}</Link>,
  quickStartGuide: (chunks: React.ReactNode) => <Link href={routePath("app.quickStartGuide")}>{chunks}</Link>,
  publicPlans: (chunks: React.ReactNode) => <Link href={routePath("app.publicPlans")}>{chunks}</Link>,
  publicOrgs: (chunks: React.ReactNode) => <Link href={routePath("app.publicOrgs")}>{chunks}</Link>,
  generalGuidance: (chunks: React.ReactNode) => <Link href={routePath("app.generalGuidance")}>{chunks}</Link>,
  funderRequirements: (chunks: React.ReactNode) => (
    <Link href={routePath("app.funderRequirements")}>{chunks}</Link>
  ),
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "FaqPage" });
  return { title: `${t("title")} | DMP Tool` };
}

const FaqPage = async () => {
  const t = await getTranslations("FaqPage");

  const renderAnswerBlock = (base: string, block: AnswerBlock) => {
    if ("paragraph" in block) {
      return <p key={block.paragraph}>{t.rich(`${base}.${block.paragraph}`, richLinks)}</p>;
    }

    return (
      <ol key="list">
        {block.list.map((item) =>
          typeof item === "string" ? (
            <li key={item}>{t.rich(`${base}.list.${item}`, richLinks)}</li>
          ) : (
            <li key={item.key}>
              {t.rich(`${base}.list.${item.key}`, richLinks)}
              <ul>
                {item.items.map((subItem) => (
                  <li key={subItem}>{t.rich(`${base}.list.${item.key}Items.${subItem}`, richLinks)}</li>
                ))}
              </ul>
            </li>
          )
        )}
      </ol>
    );
  };

  return (
    <StaticPage title={t("title")}>
      <nav aria-labelledby="faq-toc-label" className={styles.toc}>
        <p id="faq-toc-label" className={styles.tocLabel}>{t("tocLabel")}</p>
        <ul className={styles.tocList}>
          {faqGroups.map((group) => (
            <li key={group.key}>
              <a href={`#faq-${group.key}`}>{t(`groups.${group.key}.heading`)}</a>
            </li>
          ))}
        </ul>
      </nav>
      {faqGroups.map((group) => (
        <section key={group.key} aria-labelledby={`faq-${group.key}`} className={styles.group}>
          <h2 id={`faq-${group.key}`}>{t(`groups.${group.key}.heading`)}</h2>
          <FaqQuestionGroup>
            {group.questions.map((question) => {
              const base = `groups.${group.key}.questions.${question.key}`;

              return (
                <FaqQuestion key={question.key} id={`faq-${question.key}`} question={t(`${base}.question`)}>
                  {question.answer.map((block) => renderAnswerBlock(base, block))}
                </FaqQuestion>
              );
            })}
          </FaqQuestionGroup>
        </section>
      ))}
      <p className={styles.contactPrompt}>{t.rich("contactPrompt", richLinks)}</p>
    </StaticPage>
  );
};

export default FaqPage;
