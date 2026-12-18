import React from "react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Components
import StaticPage from "@/components/StaticPage";
import ExternalLink from "@/components/ExternalLink";

// Utils and other
import { GuidanceBlock, GuidanceList, guidanceSections } from "./sections";
import styles from "./generalGuidance.module.scss";

type Translator = Awaited<ReturnType<typeof getTranslations<"GeneralGuidancePage">>>;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "GeneralGuidancePage" });
  return { title: `${t("title")} | DMP Tool` };
}

const richText = (t: Translator, key: string, links: Record<string, string> = {}) =>
  t.rich(key, {
    strong: (chunks) => <strong>{chunks}</strong>,
    br: () => <br />,
    ...Object.fromEntries(
      Object.entries(links).map(([tag, href]) => [
        tag,
        (chunks: React.ReactNode) => <ExternalLink href={href}>{chunks}</ExternalLink>,
      ])
    ),
  });

const renderList = (t: Translator, list: GuidanceList, key: React.Key) => {
  const ListTag = list.type;

  return (
    <ListTag key={key}>
      {list.items.map((item) => (
        <li key={item.key}>
          {richText(t, item.key, item.links)}
          {item.children && renderList(t, item.children, `${item.key}-children`)}
        </li>
      ))}
    </ListTag>
  );
};

const renderBlock = (t: Translator, block: GuidanceBlock, index: number) => {
  if ("items" in block) {
    return renderList(t, block, index);
  }

  const Tag = block.type;
  return <Tag key={block.key}>{richText(t, block.key, block.links)}</Tag>;
};

const GeneralGuidancePage = async () => {
  const t = await getTranslations("GeneralGuidancePage");

  return (
    <StaticPage title={t("title")}>
      <nav aria-labelledby="general-guidance-contents">
        <h2 id="general-guidance-contents">{t("contentsHeading")}</h2>
        <ul>
          {guidanceSections.map((section) => (
            <li key={section.key}>
              <a href={`#${section.id}`}>{t(`contents.${section.key}`)}</a>
            </li>
          ))}
        </ul>
      </nav>

      {guidanceSections.map((section) => (
        <section key={section.key} aria-labelledby={section.id}>
          <h2 id={section.id} className={styles.sectionHeading}>{t(`sections.${section.key}.heading`)}</h2>
          {section.blocks.map((block, index) => renderBlock(t, block, index))}
        </section>
      ))}
    </StaticPage>
  );
};

export default GeneralGuidancePage;
