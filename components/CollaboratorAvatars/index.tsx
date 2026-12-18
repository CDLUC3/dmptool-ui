"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { TransitionLink } from "@/components/Form";
import styles from "./CollaboratorAvatars.module.scss";

export interface CollaboratorAvatarItem {
  id: string | number;
  /** Full name, or email when the collaborator has no name */
  name: string;
}

export interface CollaboratorAvatarsProps {
  collaborators: CollaboratorAvatarItem[];
  /** Where clicking the avatars goes, usually the Manage access page */
  href: string;
  /**
   * id for a visually hidden summary of everyone's names. Pass the same id to
   * the adjacent Manage access link's aria-describedby: the avatars themselves
   * are mouse-only, so keyboard and screen reader users get the names from there.
   */
  summaryId?: string;
  /** Number of avatars shown before collapsing the rest into a "+N" circle */
  maxVisible?: number;
  className?: string;
}

type CollaboratorLike = {
  id?: number | null;
  email?: string | null;
  user?: {
    id?: number | null;
    givenName?: string | null;
    surName?: string | null;
  } | null;
} | null;

const TONES = ["toneNavy", "toneBlue", "toneGreen", "tonePurple"] as const;

/**
 * Maps project collaborators to avatar items, skipping invites that haven't
 * been accepted yet (they have no user).
 */
export const toCollaboratorAvatarItems = (
  collaborators: readonly CollaboratorLike[] | null | undefined
): CollaboratorAvatarItem[] =>
  (collaborators ?? []).flatMap((collaborator, index) => {
    if (!collaborator?.user) return [];
    const { givenName, surName, id: userId } = collaborator.user;
    const name = [givenName, surName].filter(Boolean).join(" ") || collaborator.email || "";
    if (!name) return [];
    return [{ id: collaborator.id ?? userId ?? `collaborator-${index}`, name }];
  });

export const getCollaboratorAnchorId = (id: string | number): string => `collaborator-${id}`;

const withAnchor = (href: string, id: string | number): string =>
  `${href.split("#")[0]}#${getCollaboratorAnchorId(id)}`;

export const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return `${first}${last}`.toUpperCase();
};

const CollaboratorAvatars: React.FC<CollaboratorAvatarsProps> = ({
  collaborators,
  href,
  summaryId,
  maxVisible = 3,
  className = "",
}) => {
  const t = useTranslations("CollaboratorAvatars");
  const [isHovered, setIsHovered] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  // WCAG 1.4.13: hover content must be dismissable without moving the pointer
  useEffect(() => {
    if (!isHovered) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsDismissed(true);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isHovered]);

  if (collaborators.length === 0) return null;

  const visible = collaborators.slice(0, maxVisible);
  const hidden = collaborators.slice(maxVisible);
  const names = collaborators.map((collaborator) => collaborator.name).join(", ");

  return (
    <>
      <span
        aria-hidden="true"
        className={[styles.avatars, isDismissed && styles.dismissed, className].filter(Boolean).join(" ")}
        data-testid="collaborator-avatars"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setIsDismissed(false);
        }}
      >
        {visible.map((collaborator, index) => (
          <TransitionLink
            key={collaborator.id}
            href={withAnchor(href, collaborator.id)}
            tabIndex={-1}
            className={`${styles.avatar} ${styles[TONES[index % TONES.length]]}`}
            data-name={collaborator.name}
          >
            {getInitials(collaborator.name)}
          </TransitionLink>
        ))}
        {hidden.length > 0 && (
          <TransitionLink
            href={withAnchor(href, hidden[0].id)}
            tabIndex={-1}
            className={`${styles.avatar} ${styles.overflow}`}
            data-name={hidden.length === 1 ? hidden[0].name : t("more", { count: hidden.length })}
          >
            +{hidden.length}
          </TransitionLink>
        )}
      </span>
      {summaryId && (
        <span id={summaryId} className="hidden-accessibly">
          {t("summary", { names })}
        </span>
      )}
    </>
  );
};

export default CollaboratorAvatars;
