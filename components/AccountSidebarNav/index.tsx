import React from "react";
import { SidebarPanel } from "@/components/Container";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import styles from "@/components/AccountSidebarNav/AccountSidebarNav.module.scss";

// The possible pages for the account sidebar navigation.
export enum AccountSidebarNavPagesEnum {
  PROFILE = "profile",
  UPDATE_PASSWORD = "update-password",
  CONNECTIONS = "connections",
  NOTIFICATIONS = "notifications",
  DEV_TOOLS = "dev-tools"
}


// Possible pages for the account sidebar navigation. The current page will be excluded from the list of links.
const AccountSidebarNavPageContent = [
  { path: "profile", translationKey: "updateProfile" },
  { path: "update-password", translationKey: "updatePassword" },
  { path: "connections", translationKey: "updateConnections" },
  { path: "notifications", translationKey: "updateNotifications" },
  { path: "dev-tools", translationKey: "updateDevTools" },
]

export interface AccountSidebarNavProps {
  currentPage?: AccountSidebarNavPagesEnum;
}

/**
 * AccountSidebarNav component renders a sidebar navigation menu for the account section of the application.
 *
 * @param param0
 * @param param0.currentPage - The current page identifier which will be excluded from the link list
 * @constructor
 */
const AccountSidebarNav: React.FC<AccountSidebarNavProps> = (
  { currentPage }: AccountSidebarNavProps
): React.ReactElement => {
  const t = useTranslations("AccountLinks");

  return (
    <SidebarPanel>
      <h2 className={styles.relatedItemsHeading}>{t("relatedLinks")}</h2>
      <ul className={styles.relatedItems}>

        {AccountSidebarNavPageContent
          .filter((page) => page.path !== currentPage)
          .map((page) => (
            <li key={page.path}>
              <Link href={`/account/${page.path}`}>{t(page.translationKey)}</Link>
            </li>
          ))}
      </ul>
    </SidebarPanel>
  );
};

export default AccountSidebarNav;
