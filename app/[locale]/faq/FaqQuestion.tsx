'use client'

import React from "react";
import { Button, Disclosure, DisclosureGroup, DisclosurePanel, Heading } from "react-aria-components";

// Components
import { DmpIcon } from "@/components/Icons";

import styles from "./faq.module.scss";

export interface FaqQuestionGroupProps {
  children: React.ReactNode;
}

export const FaqQuestionGroup: React.FC<FaqQuestionGroupProps> = ({ children }) => (
  <DisclosureGroup allowsMultipleExpanded className={styles.questions}>
    {children}
  </DisclosureGroup>
);

export interface FaqQuestionProps {
  id: string;
  question: string;
  children: React.ReactNode;
}

const FaqQuestion: React.FC<FaqQuestionProps> = ({ id, question, children }) => (
  <Disclosure id={id} className={styles.question}>
    <Heading level={3} className={styles.questionHeading}>
      <Button slot="trigger" className={styles.questionTrigger}>
        <span className={styles.questionText}>{question}</span>
        <DmpIcon
          icon="keyboard_arrow_down"
          width="24px"
          height="24px"
          fill="currentColor"
          classes={styles.questionIcon}
        />
      </Button>
    </Heading>
    <DisclosurePanel className={styles.answer}>
      {children}
    </DisclosurePanel>
  </Disclosure>
);

export default FaqQuestion;
