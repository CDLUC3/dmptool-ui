'use client'

import React from "react";
import { useTranslations } from "next-intl";
import { Breadcrumb, Breadcrumbs, Link } from "react-aria-components";

// Components
import PageHeader from "@/components/PageHeader";
import { ContentContainer, LayoutContainer } from "@/components/Container";

// Utils and other
import { routePath } from "@/utils/routes";
import styles from "./StaticPage.module.scss";

export interface StaticPageProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  /** Drops the readable line-length limit, for pages whose main content is a grid */
  fullWidth?: boolean;
}

const StaticPage: React.FC<StaticPageProps> = ({ title, children, className = "", fullWidth = false }) => {
  const Global = useTranslations("Global");
  const contentClasses = [styles.content, fullWidth ? "" : styles.readable, className].filter(Boolean).join(" ");

  return (
    <>
      <PageHeader
        title={title}
        showBackButton={false}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb><Link href={routePath("app.home")}>{Global("breadcrumbs.home")}</Link></Breadcrumb>
            <Breadcrumb>{title}</Breadcrumb>
          </Breadcrumbs>
        }
      />
      <LayoutContainer>
        <ContentContainer className={contentClasses}>
          {children}
        </ContentContainer>
      </LayoutContainer>
    </>
  );
};

export default StaticPage;
