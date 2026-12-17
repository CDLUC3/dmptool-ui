"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useRouter } from "@/i18n/routing";
import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  Dialog,
  FieldError,
  Form,
  Heading,
  Label,
  Link,
  Modal,
  Radio,
  RadioGroup,
  Text,
  TextArea,
  TextField,
} from "react-aria-components";

// GraphQL
import { useQuery, useMutation } from '@apollo/client/react';
import {
  Section,
  TemplateVersionType,
  TemplateVisibility,
  CreateTemplateVersionDocument,
  MeDocument,
  TemplateDocument,
  TemplateVersionsDocument,
} from "@/generated/graphql";
import Loading from "@/components/Loading";
import { updateTemplateAction, updateSectionDisplayOrderAction } from "./actions";
// TEMP-84-STUB
import {
  archiveTemplateStub,
  renameArchivedTemplateStub,
  unarchiveTemplateStub,
  useArchivedTemplatesStub,
} from "../archivedTemplatesTempStub";
import { findSectionMoveConflicts } from "./sectionMoveConflicts";
import { DisplayLogicOrderConflict } from "@/app/types/displayLogic";
import { buildDisplayLogicConflictError } from "@/utils/displayLogicConflictError";

// Components
import {
  ContentContainer,
  LayoutWithPanel,
  SidebarPanel
} from "@/components/Container";
import PageHeaderWithTitleChange from "@/components/PageHeaderWithTitleChange";
import AddSectionButton from "@/components/AddSectionButton";
import ErrorMessages, { ErrorMessage } from "@/components/ErrorMessages";
import SectionEditContainer from "@/components/SectionEditContainer";
import TemplateLinks from "@/components/TemplateLinks";
import Spinner from "@/components/Spinner";
import { TransitionButton, TransitionLink } from "@/components/Form";

// Hooks
import { useFormatDate, useFormatDateWithMonth } from "@/hooks/useFormatDate";
import { useTemplateStatus } from "../hooks/useTemplateStatus";

// Utils and other
import logECS from "@/utils/clientLogger";
import { useToast } from "@/context/ToastContext";
import { routePath } from "@/utils/routes";
import { extractErrors } from "@/utils/errorHandler";
import styles from "./templateEditPage.module.scss";
interface TemplateInfoInterface {
  templateId: number | null;
  name: string;
}

type UpdateTemplateErrors = {
  general?: string;
  name?: string;
  description?: string;
};

const TemplateEditPage: React.FC = () => {
  const formatDate = useFormatDate();
  const formatDateWithMonth = useFormatDateWithMonth();

  const [isPublishModalOpen, setPublishModalOpen] = useState(false);
  const [isArchiveModalOpen, setArchiveModalOpen] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [isLeavingAfterArchive, startLeavingAfterArchive] = useTransition();
  const [isUnarchiveModalOpen, setUnarchiveModalOpen] = useState(false);
  const publishButtonRef = useRef<HTMLButtonElement>(null);
  const toastState = useToast();
  const [errorMessages, setErrorMessages] = useState<ErrorMessage[]>([]);
  const [templateInfo, setTemplateInfoState] = useState<TemplateInfoInterface>({
    templateId: null,
    name: "",
  });
  const [modalErrorMessages, setModalErrorMessages] = useState<string[]>([]);

  // Track saving state to prevent multiple concurrent saves and provide user feedback if needed
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  //Track local section order - using optimistic rendering
  const [localSections, setLocalSections] = useState<Section[]>([]);
  const [isReordering, setIsReordering] = useState(false);

  // Added for accessibility
  const [announcement, setAnnouncement] = useState("");

  // localization keys
  const BreadCrumbs = useTranslations("Breadcrumbs");
  const EditTemplate = useTranslations("EditTemplates");
  const DisplayLogicConflict = useTranslations("DisplayLogicConflictMessage");
  const PublishTemplate = useTranslations("PublishTemplate");
  const Messaging = useTranslations("Messaging");
  const Global = useTranslations("Global");

  // Template status hook
  const { getPublishStatusText } = useTemplateStatus();

  // Used to set the translated visibility text, based on the
  // public/private choice.
  const [visibilityText, setVisibilityText] = useState<string>("");

  // Get templateId param
  const params = useParams();
  const router = useRouter();
  //const { templateId } = params; // From route /template/:templateId
  const templateId = String(params.templateId);

  //For scrolling to error in page or modal
  const errorRef = useRef<HTMLDivElement | null>(null);
  const modalErrorRef = useRef<HTMLDivElement | null>(null);


  // Initialize publish mutation
  const [createTemplateVersionMutation] = useMutation(CreateTemplateVersionDocument);

  // TEMP-84-STUB: read `template.isArchived` once the API has it
  const archivedTemplates = useArchivedTemplatesStub();
  const isArchived = archivedTemplates.some((archived) => archived.id === Number(templateId));
  const { data: meData } = useQuery(MeDocument);

  // After unarchiving, the Unarchive button is gone, so move focus to Publish, which is back
  const [focusPublishButton, setFocusPublishButton] = useState(false);
  useEffect(() => {
    if (focusPublishButton && !isArchived) {
      publishButtonRef.current?.focus();
      setFocusPublishButton(false);
    }
  }, [focusPublishButton, isArchived]);

  // Run template query to get all templates under the given templateIdx
  const {
    data,
    loading,
    error: templateQueryErrors,
    refetch,
  } = useQuery(TemplateDocument, {
    variables: { templateId: Number(templateId) },
    fetchPolicy: "network-only", // Always fetch fresh data for this page
  });

  const { data: versionsData, refetch: refetchVersions } = useQuery(TemplateVersionsDocument, {
    variables: { templateId: Number(templateId) },
  });

  // Saving a draft also overwrites the template's latestPublish* fields, so the
  // last real publish has to come from the version history
  const lastPublishedVersion = (versionsData?.templateVersions ?? [])
    .filter((version) => version?.versionType === TemplateVersionType.Published)
    .sort((a, b) => Number(b?.version.replace(/\D/g, "")) - Number(a?.version.replace(/\D/g, "")))[0];

  const sortSections = (sections: Section[]) => {
    // Create a new array with the spread operator before sorting
    return [...sections].sort((a, b) => a.displayOrder! - b.displayOrder!);
  };

  const showSuccessToast = () => {
    const successMessage = Messaging("successfullyUpdated");
    toastState.add(successMessage, { type: "success" });
  };

  const handleArchiveTemplate = async () => {
    setIsArchiving(true);
    try {
      // TEMP-84-STUB: archiveTemplateMutation({ variables: { templateId: Number(templateId) } })
      const response = await archiveTemplateStub({
        id: Number(templateId),
        name: templateInfo.name,
        ownerDisplayName: data?.template?.owner?.displayName ?? null,
        archivedByName: meData?.me ? `${meData.me.givenName ?? ""} ${meData.me.surName ?? ""}`.trim() : null,
      });

      const generalError = response.data?.archiveTemplate?.errors?.general;
      if (generalError) {
        setErrorMessages((prev) => [...prev, generalError]);
        return;
      }

      toastState.add(EditTemplate("messages.successfullyArchived", { name: templateInfo.name }), { type: "success" });
      startLeavingAfterArchive(() => router.push(routePath("template.index")));
    } catch (err) {
      setErrorMessages((prevErrors) => [...prevErrors, EditTemplate("errors.archiveTemplateError")]);
      logECS("error", "handleArchiveTemplate", {
        error: err,
        url: { path: "/template/[templateId]" },
      });
    } finally {
      setArchiveModalOpen(false);
      setIsArchiving(false);
    }
  };

  const handleUnarchiveTemplate = async () => {
    setErrorMessages([]);
    try {
      // TEMP-84-STUB: unarchiveTemplateMutation({ variables: { templateId: Number(templateId) } })
      const response = await unarchiveTemplateStub(Number(templateId));

      const generalError = response.data?.unarchiveTemplate?.errors?.general;
      if (generalError) {
        setErrorMessages([generalError]);
        return;
      }

      setFocusPublishButton(true);
      toastState.add(EditTemplate("messages.successfullyUnarchived"), { type: "success" });
    } catch (err) {
      setErrorMessages([EditTemplate("errors.unarchiveTemplateError")]);
      logECS("error", "handleUnarchiveTemplate", {
        error: err,
        url: { path: "/template/[templateId]" },
      });
    } finally {
      setUnarchiveModalOpen(false);
    }
  };

  // Save as draft handler - calls saveTemplate with versionType 'DRAFT' and organization visibility, 
  // since drafts are only visible to the creator and admins
  const handleSaveAsDraft = async () => {
    setIsSavingDraft(true);
    await saveTemplate(TemplateVersionType.Draft, "", TemplateVisibility.Organization, setErrorMessages);
    setIsSavingDraft(false);
  };

  // Save either 'DRAFT' or 'PUBLISHED' based on versionType passed into function
  const saveTemplate = async (
    versionType: TemplateVersionType,
    comment: string | undefined,
    latestPublishVisibility: TemplateVisibility,
    setErrors: (errors: string[]) => void
  ) => {
    setErrors([]); // Clear previous errors

    try {
      const response = await createTemplateVersionMutation({
        variables: {
          templateId: Number(templateId),
          comment: comment?.length ? comment : null,
          versionType,
          latestPublishVisibility,
        },
      });

      const result = response?.data?.createTemplateVersion;

      if (!result) {
        setErrors([EditTemplate("errors.saveTemplateError")]);
        return;
      }

      if (result.errors?.general) {
        setErrors([result.errors.general]);
        return;
      }

      // Success: Close modal and show toast
      setPublishModalOpen(false);
      showSuccessToast();
      await refetch();
      await refetchVersions();
    } catch (err) {
      setErrors([EditTemplate("errors.saveTemplateError")]);

      logECS("error", "saveTemplate", {
        error: err,
        url: { path: "/template/[templateId]" },
      });
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessages([]); // Clear previous errors
    setModalErrorMessages([]); // Clear previous errors
    setIsPublishing(true);

    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);

    // Extract the selected radio button value, and make it upper case to match TemplateVisibility enum values
    const latestPublishVisibility = formData.get("visibility")?.toString().toUpperCase() as TemplateVisibility;
    const changeLog = formData.get("change_log")?.toString();

    await saveTemplate(TemplateVersionType.Published, changeLog, latestPublishVisibility, setModalErrorMessages);
    setIsPublishing(false);
  };

  const handlePressPublishTemplate = () => {
    setPublishModalOpen(true);
  };

  // Call Server Action updateTemplateAction
  const updateTemplate = async (templateInfo: TemplateInfoInterface) => {
    if (templateInfo.templateId === null) {
      // Handle the case where templateId is null (e.g., log an error or return early)
      logECS("error", "updateTemplate", {
        error: "templateId is null",
        url: {
          path: routePath("template.show", { templateId: "unknown" }),
        },
      });
      return {
        success: false,
        errors: [EditTemplate("errors.updateTemplateError")],
        data: null,
      };
    }

    // Don't need a try-catch block here, as the error is handled in the server action
    const response = await updateTemplateAction({
      templateId: templateInfo.templateId,
      name: templateInfo.name,
    });

    if (response.redirect) {
      router.push(response.redirect);
    }

    return {
      success: response.success,
      errors: response.errors,
      data: response.data,
    };
  };

  const handleTitleChange = async (newTitle: string) => {
    const result = await updateTemplate({
      ...templateInfo,
      name: newTitle,
    });

    if (!result.success) {
      setErrorMessages([EditTemplate("errors.updateTitleError")]);
    } else {
      if (result.data?.errors) {
        // Handle errors as an object with general or field-level errors
        const errs = extractErrors<UpdateTemplateErrors>(result?.data?.errors, ["general", "name", "description"]);
        if (errs.length > 0) {
          setErrorMessages(errs);
          return;
        }
        setTemplateInfoState({
          ...templateInfo,
          name: newTitle,
        });
        // TEMP-84-STUB
        renameArchivedTemplateStub(Number(templateId), newTitle);

        const successMessage = EditTemplate("messages.successfullyUpdatedTitle");
        toastState.add(successMessage, { type: "success" });
      }
    }
  };

  function handleVisibilityChange(value: string) {
    if (value == "public") {
      setVisibilityText(PublishTemplate("bullet.publishingTemplate3"));
    } else if (value == "organization") {
      setVisibilityText(PublishTemplate("bullet.publishingTemplate3Private"));
    }
  }

  // Call Server Action updateSectionDisplayOrderAction
  const updateSectionDisplayOrder = async (sectionId: number, newDisplayOrder: number) => {
    if (!sectionId) {
      logECS("error", "updateSectionDisplayOrder", {
        error: "No sectionId",
        url: {
          path: routePath("template.show", { templateId }),
        },
      });
      return {
        success: false,
        errors: [EditTemplate("errors.updateDisplayOrderError")],
        data: null,
      };
    }

    // Don't need a try-catch block here, as the error is handled in the server action
    const response = await updateSectionDisplayOrderAction({
      sectionId,
      newDisplayOrder,
    });

    if (response.redirect) {
      router.push(response.redirect);
    }

    return {
      success: response.success,
      errors: response.errors,
      data: response.data,
    };
  };

  // Optimistic update function
  const updateLocalSectionOrder = (sectionId: number, newDisplayOrder: number) => {
    setLocalSections((prevSections) => {
      const oldSections = [...prevSections];
      const movedSection = oldSections.find((s) => s.id === sectionId);
      if (!movedSection || movedSection.displayOrder == null) return prevSections;

      const oldOrder = movedSection.displayOrder;

      const updatedSections = oldSections.map((section) => {
        if (section.id === sectionId) {
          // The moved section gets the new displayOrder
          return { ...section, displayOrder: newDisplayOrder };
        }

        if (section.displayOrder == null) return section;

        // Shift other sections' displayOrders based on direction
        if (newDisplayOrder > oldOrder) {
          // Moving down: shift up sections in between
          if (section.displayOrder > oldOrder && section.displayOrder <= newDisplayOrder) {
            return { ...section, displayOrder: section.displayOrder - 1 };
          }
        } else if (newDisplayOrder < oldOrder) {
          // Moving up: shift down sections in between
          if (section.displayOrder >= newDisplayOrder && section.displayOrder < oldOrder) {
            return { ...section, displayOrder: section.displayOrder + 1 };
          }
        }

        return section;
      });

      return sortSections(updatedSections);
    });
  };

  const validateSectionMove = (
    sectionId: number,
    newDisplayOrder: number
  ): { isValid: boolean; message?: string; conflicts?: DisplayLogicOrderConflict[] } => {
    const currentSection = localSections.find((s) => s.id === sectionId);

    // If current section doesn't exist in localSections
    if (!currentSection || currentSection.displayOrder == null) {
      const errorMsg = EditTemplate("errors.updateDisplayOrderError");
      return { isValid: false, message: errorMsg };
    }

    // If new display order is zero
    const maxDisplayOrder = Math.max(...localSections.map((s) => s.displayOrder || 0));
    if (newDisplayOrder < 1) {
      const errorMsg = EditTemplate("errors.displayOrderAlreadyAtTop");
      return { isValid: false, message: errorMsg };
    }

    // If new display order exceeds max number of sections
    if (newDisplayOrder > maxDisplayOrder) {
      const errorMsg = EditTemplate("errors.cannotMoveFurtherDown");
      return { isValid: false, message: errorMsg };
    }

    // If new display order is same as current display order
    if (currentSection.displayOrder === newDisplayOrder) {
      const errorMsg = EditTemplate("errors.cannotMoveFurtherUpOrDown");
      return { isValid: false, message: errorMsg };
    }

    // If the move would put a question above a trigger question its display logic depends on
    const conflicts = findSectionMoveConflicts(localSections, sectionId, newDisplayOrder);
    if (conflicts.length > 0) {
      return { isValid: false, conflicts };
    }

    return { isValid: true };
  };

  // Build the error for a section move that would break display logic, with links to each question whose display
  // logic is blocking it
  const toDisplayLogicConflictError = (conflicts: DisplayLogicOrderConflict[], sections: Section[]): ErrorMessage => {
    return buildDisplayLogicConflictError({
      conflicts,
      questions: sections.flatMap((section) => section.questions ?? []),
      templateId,
      message: EditTemplate("errors.displayLogicOrderConflict"),
      linksHeading: DisplayLogicConflict("questionsHeading"),
      untitledQuestion: (id) => DisplayLogicConflict("untitledQuestion", { id }),
    });
  };

  const handleSectionMove = async (sectionId: number, newDisplayOrder: number) => {
    if (isReordering) return; // Prevent concurrent operations

    // Remove all current errors
    setErrorMessages([]);

    const { isValid, message, conflicts } = validateSectionMove(sectionId, newDisplayOrder);
    if (conflicts) {
      // Show the questions whose display logic is blocking the move, with links to edit them
      setErrorMessages([toDisplayLogicConflictError(conflicts, localSections)]);
      return;
    }
    if (!isValid && message) {
      // Deliver toast error messages
      toastState.add(message, { type: "error" });
      return;
    }

    // Wait for the server to accept the move before reordering the sections, so that a move the server
    // rejects (e.g. because it would break display logic) never appears to happen
    setIsReordering(true);

    const result = await updateSectionDisplayOrder(sectionId, newDisplayOrder);
    const moveFailed = !result.success || !!result.data?.errors?.general;

    if (!result.success) {
      await refetch();
      const errors = result.errors;
      if (Array.isArray(errors)) {
        setErrorMessages((prev) => [...prev, ...errors]);
      }
    } else if (result.data?.errors?.general) {
      // The server can reject a move that the check above allowed, e.g. when display logic was added after the
      // page loaded. Check the latest display logic so the same message is shown as for the check above
      const refetched = await refetch();
      const latestSections = (refetched?.data?.template?.sections ?? [])
        .filter((section): section is Section => section !== null);

      const latestConflicts = findSectionMoveConflicts(latestSections, sectionId, newDisplayOrder);
      if (latestConflicts.length > 0) {
        setErrorMessages([toDisplayLogicConflictError(latestConflicts, latestSections)]);
      } else {
        setErrorMessages((prev) => [...prev, result.data?.errors?.general || ""]);
      }
    } else {
      updateLocalSectionOrder(sectionId, newDisplayOrder);
    }
    // After successful update

    // Scroll user to the reordered section
    const focusedElement = document.activeElement;

    // Check if an element is actually focused
    if (focusedElement) {
      // Scroll the focused element into view
      focusedElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "nearest",
      });
    }
    // Only announce the move if it succeeded. Failures are announced by ErrorMessages (role="alert"), so clear the
    // announcement to avoid a stale or conflicting message
    setAnnouncement(moveFailed ? "" : EditTemplate("messages.sectionMoved", { displayOrder: newDisplayOrder }));
    setIsReordering(false);
  };

  // Need to set this info to update template title
  useEffect(() => {
    if (data?.template) {
      setTemplateInfoState({
        templateId: data.template.id ? Number(data.template.id) : null,
        name: data.template.name || "",
      });
    }

    if (data?.template?.sections) {
      const sorted = sortSections(data.template.sections.filter((section): section is Section => section !== null));
      setLocalSections(sorted);
    }
  }, [data]);

  if (loading) {
    return <Loading message={Global("messaging.loading")} variant="fullscreen" />;
  }

  if (templateQueryErrors) {
    return <ErrorMessages errors={[EditTemplate("errors.getTemplatesError")]} />;
  }

  const template = data?.template;

  if (!template) {
    return <div>{EditTemplate("errors.noTemplateFound")}</div>;
  }

  // Format the latest publish date if it exists
  const formattedPublishDate = template.latestPublishDate ? formatDate(template.latestPublishDate) : null;

  // Use localSections instead of sortedSections in render
  const sectionsToRender =
    localSections.length > 0
      ? localSections
      : template.sections
        ? sortSections(template.sections.filter((section): section is Section => section !== null))
        : [];

  const description =
    `by ${template?.owner?.displayName}` +
    (template?.latestPublishVersion ? ` - ${Global("version")}: ${template.latestPublishVersion}` : "") +
    (formattedPublishDate ? ` - ${Global("lastUpdated")}: ${formattedPublishDate}` : "");

  return (
    <div>
      <Loading
        variant="fullscreen"
        isActive={isLeavingAfterArchive}
        message={EditTemplate("messages.returningToTemplates")}
      />
      <PageHeaderWithTitleChange
        title={templateInfo.name}
        description={description}
        descriptionAppend={
          <>
            {isArchived && (
              <>
                - <span className={styles.archivedChip}>{EditTemplate("archived.status")}</span>{" "}
              </>
            )}
            -{" "}
            <TransitionLink
              className={styles.templateHistoryLink}
              href={routePath("template.history", { templateId })}
            >
              {Global("links.viewHistory")}
            </TransitionLink>
          </>
        }
        linkText={EditTemplate("links.editTemplateTitle")}
        labelText={EditTemplate("templateTitleLabel")}
        showBackButton={false}
        breadcrumbs={
          <Breadcrumbs>
            <Breadcrumb>
              <Link href="/">{BreadCrumbs("home")}</Link>
            </Breadcrumb>
            <Breadcrumb>
              <Link href="/template">{BreadCrumbs("templates")}</Link>
            </Breadcrumb>
            <Breadcrumb>{template.name}</Breadcrumb>
          </Breadcrumbs>
        }
        className="page-template-overview"
        onTitleChange={handleTitleChange}
      />

      <ErrorMessages
        errors={errorMessages}
        ref={errorRef}
      />

      {isArchived && (
        <div className={styles.archivedBanner} data-testid="archived-banner">
          <p>{EditTemplate("archived.banner")}</p>
          <Button onPress={() => setUnarchiveModalOpen(true)}>
            {EditTemplate("button.unarchiveTemplate")}
          </Button>
        </div>
      )}

      <LayoutWithPanel>
        <ContentContainer>
          {sectionsToRender.length > 0 && (
            <div>
              {sectionsToRender
                .filter((section) => section.id != null)
                .map((section) => (
                  <SectionEditContainer
                    key={section.id}
                    sectionId={section.id as number}
                    displayOrder={section.displayOrder!}
                    templateId={templateId}
                    setErrorMessages={setErrorMessages}
                    onMoveUp={
                      section.displayOrder != null
                        ? () => handleSectionMove(section.id!, section.displayOrder! - 1)
                        : undefined
                    }
                    onMoveDown={
                      section.displayOrder != null
                        ? () => handleSectionMove(section.id!, section.displayOrder! + 1)
                        : undefined
                    }
                  />
                ))}
            </div>
          )}
          <AddSectionButton href={`/template/${templateId}/section/new`} />

        </ContentContainer>
        <SidebarPanel className="sidebar">
          <div className="status-panel-content side-panel">
            <div className="buttonContainer withBorder mb-5">
              <TransitionButton
                data-secondary
                className="secondary"
                onPress={handleSaveAsDraft}
                isDisabled={isSavingDraft}
                loadingLabel={EditTemplate("button.savingDraft")}
              >
                {EditTemplate("button.saveAsDraft")}
              </TransitionButton>
              {!isArchived && (
                <Button ref={publishButtonRef} onPress={() => handlePressPublishTemplate()}>
                  {EditTemplate("button.publishTemplate")}
                </Button>
              )}
            </div>

            <div className="side-panel-content">
              <div className="panelRow mb-5">
                <div>
                  <h3>{EditTemplate("button.previewTemplate")}</h3>
                </div>
                <TransitionLink
                  href={routePath("template.preview", { templateId })}
                  className="side-panel-link"
                >
                  {Global('buttons.preview')}
                </TransitionLink>
              </div>

              {(template.isDirty && !template.latestPublishDate && !isArchived) && (
                <div className="panelRow mb-5">
                  <div>
                    <h3>{EditTemplate("button.publishTemplate")}</h3>
                    <p>{EditTemplate("draft")}</p>
                  </div>
                  <Link
                    href="#"
                    onPress={() => setPublishModalOpen(true)}
                    className="side-panel-link"
                  >
                    {EditTemplate("links.edit")}
                  </Link>
                </div>
              )}

              <div className="panelRow mb-5">
                <div>
                  <h3>{EditTemplate("heading.visibilitySettings")}</h3>
                  <p>
                    {isArchived
                      ? EditTemplate("archived.visibility")
                      : getPublishStatusText(template.isDirty, template?.latestPublishDate)}
                  </p>
                </div>
                {!isArchived && (
                  <Link
                    href="#"
                    onPress={() => setPublishModalOpen(true)}
                    className="side-panel-link"
                  >
                    {EditTemplate("links.edit")}
                  </Link>
                )}
              </div>

              <div className="panelRow mb-5">
                <div>
                  <h3>{EditTemplate("heading.feedbackAndCollaboration")}</h3>
                  <p>{EditTemplate("allowAccess")}</p>
                </div>
                <TransitionLink
                  href={`/template/${templateId}/access`}
                  className="side-panel-link"
                >
                  {EditTemplate("links.manageAccess")}
                </TransitionLink>
              </div>

              <div className="panelRow mb-5">
                <div>
                  <h3>{EditTemplate("heading.history")}</h3>
                </div>
                <TransitionLink
                  href={`/template/${templateId}/history`}
                  className="side-panel-link"
                >
                  {EditTemplate("links.templateHistory")}
                </TransitionLink>
              </div>
            </div>
          </div>

          {/* Funder and sample plan links are only shown for templates owned by a funder */}
          {template.owner?.funder && (
            <div className={`status-panel-content side-panel ${styles.linksPanel}`} data-testid="template-links-panel">
              <TemplateLinks templateId={Number(templateId)} />
            </div>
          )}
        </SidebarPanel>
        {!isArchived && (
          <div className="template-archive-container">
            <div className="main-content">
              <h2>{EditTemplate("heading.archiveTemplate")}</h2>
              <p>{EditTemplate("description.archiveTemplate")}</p>
              <Button
                data-tertiary
                className="secondary my-3"
                data-testid="archive-template"
                onPress={() => setArchiveModalOpen(true)}
              >
                {EditTemplate("button.archiveTemplate")}
              </Button>
            </div>
          </div>
        )}

        <Modal
          isDismissable={!isArchiving}
          isKeyboardDismissDisabled={isArchiving}
          isOpen={isArchiveModalOpen}
          onOpenChange={setArchiveModalOpen}
        >
          <Dialog role="alertdialog" data-testid="archive-dialog">
            <Heading slot="title">{EditTemplate("archiveDialog.heading")}</Heading>
            <p>{EditTemplate("archiveDialog.intro", { name: templateInfo.name })}</p>
            <ul className={styles.archivePoints}>
              <li>{EditTemplate("archiveDialog.plansKeepWorking")}</li>
              <li>{EditTemplate("archiveDialog.removedFromOrganization")}</li>
              {template.latestPublishDate && <li>{EditTemplate("archiveDialog.unpublished")}</li>}
              <li>{EditTemplate("archiveDialog.recoverable")}</li>
            </ul>
            <div className={styles.confirmActions}>
              <Button
                className={`secondary ${styles.confirmButton}`}
                autoFocus
                isDisabled={isArchiving}
                onPress={() => setArchiveModalOpen(false)}
              >
                {Global("buttons.cancel")}
              </Button>
              <Button
                className={`danger ${styles.confirmButton}`}
                isPending={isArchiving}
                onPress={handleArchiveTemplate}
              >
                {isArchiving ? (
                  <>
                    <Spinner isActive className={styles.buttonSpinner} />
                    {EditTemplate("button.archiving")}
                  </>
                ) : (
                  EditTemplate("button.archiveTemplate")
                )}
              </Button>
            </div>
          </Dialog>
        </Modal>

        <Modal
          isDismissable
          isOpen={isUnarchiveModalOpen}
          onOpenChange={setUnarchiveModalOpen}
        >
          <Dialog role="alertdialog" data-testid="unarchive-dialog">
            <Heading slot="title">{EditTemplate("unarchiveDialog.heading")}</Heading>
            <p>{EditTemplate("unarchiveDialog.description")}</p>
            <div className={styles.confirmActions}>
              <Button
                className={`secondary ${styles.confirmButton}`}
                autoFocus
                onPress={() => setUnarchiveModalOpen(false)}
              >
                {Global("buttons.cancel")}
              </Button>
              <TransitionButton
                className={styles.confirmButton}
                onPress={handleUnarchiveTemplate}
                loadingLabel={EditTemplate("button.unarchiving")}
                showLoading={false}
              >
                {EditTemplate("button.unarchiveTemplate")}
              </TransitionButton>
            </div>
          </Dialog>
        </Modal>

        <Modal
          isDismissable
          onOpenChange={setPublishModalOpen}
          isOpen={isPublishModalOpen}
          data-testid="modal"
        >
          <Dialog>
            <div ref={modalErrorRef}>
              <Form
                onSubmit={(e) => handleSubmit(e)}
                data-testid="publishForm"
              >
                {modalErrorMessages.length > 0 && (
                  <ErrorMessages errors={modalErrorMessages} ref={modalErrorRef} />
                )}
                <Heading slot="title">{PublishTemplate("heading.publish")}</Heading>

                <RadioGroup
                  name="visibility"
                  onChange={handleVisibilityChange}
                  isRequired
                  defaultValue={
                    lastPublishedVersion?.visibility === TemplateVisibility.Public
                      ? "public"
                      : lastPublishedVersion?.visibility === TemplateVisibility.Organization
                        ? "organization"
                        : undefined
                  }
                >
                  <Label>{PublishTemplate("heading.visibilitySettings")}</Label>
                  <Text
                    slot="description"
                    className="help"
                  >
                    {PublishTemplate("descPublishedTemplate")}
                  </Text>
                  {lastPublishedVersion && (
                    <p className={styles.lastPublished} data-testid="lastPublishedVisibility">
                      {PublishTemplate.rich("lastPublishedVisibility", {
                        version: lastPublishedVersion.version,
                        date: formatDateWithMonth(lastPublishedVersion.created),
                        visibility: lastPublishedVersion.visibility === TemplateVisibility.Public
                          ? PublishTemplate("radioBtn.public")
                          : PublishTemplate("radioBtn.organizationOnly"),
                        strong: (chunks) => <strong>{chunks}</strong>,
                      })}
                      {template.isDirty && ` ${PublishTemplate("unpublishedChangesSinceLastPublish")}`}
                    </p>
                  )}
                  <Radio
                    data-testid="visPublic"
                    value="public"
                    className={`${styles.radioBtn} react-aria-Radio`}
                  >
                    <div>
                      <span>{PublishTemplate("radioBtn.public")}</span>
                      <p className="text-gray-600 text-sm">{PublishTemplate("radioBtn.publicHelpText")}</p>
                    </div>
                  </Radio>
                  <Radio
                    data-testid="visPrivate"
                    value="organization"
                    className={`${styles.radioBtn} react-aria-Radio`}
                  >
                    <div>
                      <span>{PublishTemplate("radioBtn.organizationOnly")}</span>
                      <p className="text-gray-600 text-sm">{PublishTemplate("radioBtn.orgOnlyHelpText")}</p>
                    </div>
                  </Radio>
                  <FieldError>{PublishTemplate("messages.errors.selectVisibilityError")}</FieldError>
                </RadioGroup>

                <p>
                  <strong>{PublishTemplate("heading.publishingThisTemplate")}</strong>
                </p>

                <ul>
                  <li>{PublishTemplate("bullet.publishingTemplate")}</li>
                  <li>{PublishTemplate("bullet.publishingTemplate2")}</li>
                  {visibilityText && <li data-testid="visText">{visibilityText}</li>}
                </ul>
                <div className="">
                  <TextField
                    name="change_log"
                    isRequired
                  >
                    <Label>{PublishTemplate("heading.changeLog")}</Label>
                    <Text
                      slot="description"
                      className="help"
                    >
                      {PublishTemplate("descChangeLog")}
                    </Text>
                    <TextArea
                      data-testid="changeLog"
                      style={{ height: "100px" }}
                    />
                    <FieldError>{PublishTemplate("messages.errors.changeLogRequiredError")}</FieldError>
                  </TextField>
                </div>

                <div className="modal-actions">
                  <div className="">
                    <Button
                      data-secondary
                      onPress={() => setPublishModalOpen(false)}
                    >
                      {PublishTemplate("button.close")}
                    </Button>
                  </div>
                  <div className="">
                    <TransitionButton
                      type="submit"
                      isDisabled={isPublishing}
                      loadingLabel={PublishTemplate("button.publishing")}
                      loadingVariant="inline"
                      showLoading={false}
                    >
                      {PublishTemplate("button.saveAndPublish")}
                    </TransitionButton>

                  </div>
                </div>
              </Form>
            </div>
          </Dialog>
        </Modal>
        <div
          aria-live="polite"
          aria-atomic="true"
          className="hidden-accessibly"
        >
          {announcement}
        </div>
      </LayoutWithPanel>
    </div >
  );
};

export default TemplateEditPage;
