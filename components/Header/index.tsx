"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useQuery } from "@apollo/client/react";

import { useRouter, Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { useAuthContext } from "@/context/AuthContext";
import { useCsrf } from "@/context/CsrfContext";
import { MeDocument, UserRole } from "@/generated/graphql";

import {
  Button,
  Disclosure,
  DisclosurePanel,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Separator,
} from "react-aria-components";
import styles from "./header.module.scss";
import LanguageSelector from "../LanguageSelector";
import { TransitionLink } from "@/components/Form";
import { routePath } from "@/utils/routes";
import logECS from '@/utils/clientLogger';
import {
  NavItem,
  mainNavItems,
  createPlanNavItem,
  publicNavItems,
  aboutNavItems,
  adminNavItems,
  adminNavItem,
  accountNavItem,
  accountNavItems,
  navItemHref,
} from "./navItems";

interface NavMenuEntry {
  id: string;
  label: React.ReactNode;
  textValue: string;
  href?: string;
  onAction?: () => void;
  testId?: string;
  mobileTestId?: string;
  separatorBefore?: boolean;
}

function NavMenu({ label, testId, entries }: { label: string; testId: string; entries: NavMenuEntry[] }) {
  return (
    <MenuTrigger>
      <Button
        className={`link ${styles.menuTrigger}`}
        data-testid={testId}
      >
        {label}
        <span
          className={styles.chevron}
          aria-hidden="true"
        />
      </Button>
      <Popover
        placement="bottom start"
        className={`react-aria-Popover ${styles.navPopover}`}
      >
        <Menu
          aria-label={label}
          className={`react-aria-Menu ${styles.navMenu}`}
        >
          {entries.flatMap((entry) => [
            ...(entry.separatorBefore ? [<Separator key={`${entry.id}-separator`} />] : []),
            <MenuItem
              key={entry.id}
              id={entry.id}
              href={entry.href}
              onAction={entry.onAction}
              textValue={entry.textValue}
              data-testid={entry.testId}
              className={`react-aria-MenuItem ${styles.navMenuItem}`}
            >
              {entry.label}
            </MenuItem>,
          ])}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}

// The mobile version of NavMenu: a disclosure that expands in place, so the menu can scroll as one list
function MobileNavGroup({
  label,
  testId,
  entries,
  onNavigate,
}: {
  label: string;
  testId: string;
  entries: NavMenuEntry[];
  onNavigate: () => void;
}) {
  return (
    <Disclosure className={styles.mobileNavGroup}>
      <Button
        slot="trigger"
        className={styles.mobileNavLink}
        data-testid={testId}
      >
        {label}
        <span
          className={styles.chevron}
          aria-hidden="true"
        />
      </Button>
      <DisclosurePanel>
        <ul className={styles.mobileSubmenu}>
          {entries.map((entry) => (
            <li
              key={entry.id}
              className={entry.separatorBefore ? styles.mobileSeparatorBefore : undefined}
            >
              {entry.href ? (
                <Link
                  href={entry.href}
                  className={styles.mobileSubmenuLink}
                  onClick={onNavigate}
                >
                  {entry.label}
                </Link>
              ) : (
                <Button
                  className={styles.mobileSubmenuLink}
                  data-testid={entry.mobileTestId}
                  onPress={entry.onAction}
                >
                  {entry.label}
                </Button>
              )}
            </li>
          ))}
        </ul>
      </DisclosurePanel>
    </Disclosure>
  );
}

function Header() {
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const openMobileMenuRef = useRef<HTMLButtonElement>(null);
  const closeMobileMenuRef = useRef<HTMLButtonElement>(null);
  const {
    isAuthenticated,
    setIsAuthenticated,
    clearCache,
    clearAuthData
  } = useAuthContext();
  const router = useRouter();
  const { getCsrfToken } = useCsrf();
  const t = useTranslations("Header");
  const Admin = useTranslations("Admin");
  const Account = useTranslations("Account");
  const { data: meData } = useQuery(MeDocument, { skip: !isAuthenticated });

  // Only controls what is shown; the backend enforces admin permissions
  const isAdminUser = meData?.me?.role === UserRole.Admin || meData?.me?.role === UserRole.Superadmin;
  const visibleMainNavItems = mainNavItems.filter((item) => !item.adminOnly || isAdminUser);

  const locales = [
    {
      id: "en-US",
      name: t("subMenuEnglish"),
    },
    {
      id: "pt-BR",
      name: t("subMenuPortuguese"),
    },
  ];

  // The mobile menu can only be focused once it's no longer inert, so focus moves into it after it renders open
  useEffect(() => {
    if (!showMobileMenu) return;
    closeMobileMenuRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowMobileMenu(false);
        openMobileMenuRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showMobileMenu]);

  const handleLogout = async () => {
    setShowMobileMenu(false);
    try {
      const csrfToken = await getCsrfToken();
      const response = await fetch(`${process.env.NEXT_PUBLIC_AUTH_ENDPOINT}/sign-out`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrfToken || "",
        },
      });

      if (response.ok) {
        await clearAuthData();
        await router.push(routePath("app.login"));
      } else {
        logECS("error", "handleLogout", {
          error: new Error("Failed to logout"),
        });
        setIsAuthenticated(false);
        clearCache();
        await router.push(routePath("app.login"));
      }
    } catch (err) {
      logECS("error", "handleLogout", {
        error: err as Error,
      });
      setIsAuthenticated(false);
      clearCache();
      await router.push(routePath("app.login"));
    }
  };

  function openMobileMenu() {
    setShowMobileMenu(true);
  }

  function closeMobileMenu() {
    setShowMobileMenu(false);
    openMobileMenuRef.current?.focus();
  }

  // The header stays mounted when a link navigates, so the menu has to be closed by hand
  function closeMobileMenuOnNavigate() {
    setShowMobileMenu(false);
  }

  const renderLabel = (item: NavItem, translate: (key: string) => string = t) => translate(item.labelKey);

  const toMenuEntry = (item: NavItem, translate: (key: string) => string = t): NavMenuEntry => ({
    id: item.labelKey,
    href: navItemHref(item),
    label: renderLabel(item, translate),
    textValue: translate(item.labelKey),
  });

  const aboutEntries = aboutNavItems.map((item) => toMenuEntry(item));
  const adminEntries = [
    toMenuEntry(adminNavItem),
    ...adminNavItems.map((item) => toMenuEntry(item, Admin)),
  ];
  const accountEntries: NavMenuEntry[] = [
    toMenuEntry(accountNavItem),
    ...accountNavItems.map((item) => toMenuEntry(item, Account)),
    {
      id: "logout",
      label: t("btnLogout"),
      textValue: t("btnLogout"),
      onAction: handleLogout,
      testId: "logoutButtonDesktop",
      mobileTestId: "logoutButtonMobile",
      separatorBefore: true,
    },
  ];

  return (
    <header className={styles.header}>
      <div className={styles.utilityBar}>
        <div className={`${styles.container} ${styles.utilityBarContent}`}>
          <LanguageSelector
            locales={locales}
            label={t("menuLanguage")}
          />
        </div>
      </div>
      <div className={`${styles.container} ${styles.headerContent}`}>
        <div className={`${styles.headerLogo} ${styles.grow}`}>
          <Link href={routePath("app.home")}>
            <Image
              src="/images/dmplogo.svg"
              width={200}
              height={28}
              alt={t("logoHomeLink")}
              loading="eager" // tell the browser to load this immediately for better performance
              priority // Next.js 13+ way to indicate high priority for this image
            />
          </Link>
        </div>

        <nav
          className={`${styles.navigation} ${styles.desktop}`}
          aria-label={t("menuMainNavigation")}
        >
          <ul>
            {/* Show authenticated user items first when logged in */}
            {isAuthenticated === true &&
              visibleMainNavItems.map((item) => (
                <li key={item.labelKey}>
                  <Link href={navItemHref(item)}>{renderLabel(item)}</Link>
                </li>
              ))}

            {/* Always show public items */}
            {publicNavItems.map((item) => (
              <li key={item.labelKey}>
                <Link href={navItemHref(item)}>{renderLabel(item)}</Link>
              </li>
            ))}

            <li>
              <NavMenu
                label={t("menuAbout")}
                testId="aboutMenuDesktop"
                entries={aboutEntries}
              />
            </li>

            {/* Show authenticated user items */}
            {isAuthenticated === true && (
              <>
                {isAdminUser && (
                  <li>
                    <NavMenu
                      label={t("menuAdmin")}
                      testId="adminMenuDesktop"
                      entries={adminEntries}
                    />
                  </li>
                )}

                <li>
                  <NavMenu
                    label={t("menuAccount")}
                    testId="accountMenuDesktop"
                    entries={accountEntries}
                  />
                </li>

                <li>
                  <TransitionLink
                    href={navItemHref(createPlanNavItem)}
                    className="button-link button--primary"
                  >
                    {t(createPlanNavItem.labelKey)}
                  </TransitionLink>
                </li>
              </>
            )}

            {/* Show login/signup for non-authenticated users */}
            {isAuthenticated === false && (
              <>
                <li>
                  <Button
                    className="react-aria-Button primary"
                    onPress={() => router.push(routePath("app.login"))}
                  >
                    {t("btnLogin")}
                  </Button>
                </li>
                <li>
                  <Button
                    className="react-aria-Button secondary"
                    onPress={() => router.push(routePath("app.signup"))}
                  >
                    {t("btnSignup")}
                  </Button>
                </li>
              </>
            )}
          </ul>
        </nav>

        {/*Mobile */}
        <Button
          ref={openMobileMenuRef}
          className={`${styles.mobile} ${styles.iconButton}`}
          id="mobile-menu-open"
          aria-label={t("btnOpenMenu")}
          aria-expanded={showMobileMenu}
          aria-controls="mobile-navigation"
          onPress={openMobileMenu}
        >
          <Image
            src="/images/mobile-menu.svg"
            width={25}
            height={37}
            alt=""
          />
        </Button>
        <div
          id="mobile-navigation"
          className={`${styles.mobile} ${styles.mobileMenu} ${showMobileMenu ? styles.showMenu : ""}`}
          inert={!showMobileMenu}
        >
          <Button
            ref={closeMobileMenuRef}
            id="mobile-menu-close"
            className={styles.iconButton}
            aria-label={t("btnCloseMenu")}
            onPress={closeMobileMenu}
          >
            <Image
              src="/images/blue-arrow.svg"
              className={styles.closeIcon}
              width={28}
              height={39}
              alt=""
            />
          </Button>
          <nav aria-label={t("menuMainNavigation")}>
            <ul className={styles.mobileNavList}>
              {/* Show authenticated user items first when logged in */}
              {isAuthenticated === true &&
                visibleMainNavItems.map((item) => (
                  <li key={item.labelKey}>
                    <Link
                      href={navItemHref(item)}
                      className={styles.mobileNavLink}
                      onClick={closeMobileMenuOnNavigate}
                    >
                      {renderLabel(item)}
                    </Link>
                  </li>
                ))}

              {/* Always show public items */}
              {publicNavItems.map((item) => (
                <li key={item.labelKey}>
                  <Link
                    href={navItemHref(item)}
                    className={styles.mobileNavLink}
                    onClick={closeMobileMenuOnNavigate}
                  >
                    {renderLabel(item)}
                  </Link>
                </li>
              ))}

              <li>
                <MobileNavGroup
                  label={t("menuAbout")}
                  testId="aboutMenuMobile"
                  entries={aboutEntries}
                  onNavigate={closeMobileMenuOnNavigate}
                />
              </li>

              {/* Show authenticated user items */}
              {isAuthenticated === true && (
                <>
                  {isAdminUser && (
                    <li>
                      <MobileNavGroup
                        label={t("menuAdmin")}
                        testId="adminMenuMobile"
                        entries={adminEntries}
                        onNavigate={closeMobileMenuOnNavigate}
                      />
                    </li>
                  )}

                  <li>
                    <MobileNavGroup
                      label={t("menuAccount")}
                      testId="accountMenuMobile"
                      entries={accountEntries}
                      onNavigate={closeMobileMenuOnNavigate}
                    />
                  </li>
                </>
              )}
            </ul>

            <div className={styles.mobileActions}>
              {isAuthenticated === true && (
                <TransitionLink
                  href={navItemHref(createPlanNavItem)}
                  className="button-link button--primary"
                  onClick={closeMobileMenuOnNavigate}
                >
                  {t(createPlanNavItem.labelKey)}
                </TransitionLink>
              )}

              {/* Show login/signup for non-authenticated users */}
              {isAuthenticated === false && (
                <>
                  <Button
                    className="react-aria-Button primary"
                    onPress={() => {
                      closeMobileMenuOnNavigate();
                      router.push(routePath("app.login"));
                    }}
                  >
                    {t("btnLogin")}
                  </Button>
                  <Button
                    className="react-aria-Button secondary"
                    onPress={() => {
                      closeMobileMenuOnNavigate();
                      router.push(routePath("app.signup"));
                    }}
                  >
                    {t("btnSignup")}
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}

export default Header;
