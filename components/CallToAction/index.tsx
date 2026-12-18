import React from "react";
import classNames from "classnames";

// Components
import TransitionLink from "@/components/TransitionLink";

// Utils and other
import styles from "./CallToAction.module.scss";

export interface CallToActionProps {
  heading: string;
  description: string;
  linkText: string;
  href: string;
  variant?: "yellow" | "blue";
  showArrow?: boolean;
  className?: string;
}

const CallToAction: React.FC<CallToActionProps> = ({
  heading,
  description,
  linkText,
  href,
  variant = "yellow",
  showArrow = false,
  className,
}) => {
  return (
    <section className={classNames(styles.callToAction, styles[variant], className)}>
      <div className={styles.text}>
        <h2 className={styles.heading}>{heading}</h2>
        <p className={styles.description}>{description}</p>
      </div>
      <TransitionLink href={href} className={classNames(styles.link, { [styles.arrow]: showArrow })}>
        {linkText}
      </TransitionLink>
    </section>
  );
};

export default CallToAction;
