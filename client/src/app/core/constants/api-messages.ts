/**
 * Centralized constant error, warning, and toast notifications.
 * Eliminates magic strings across the frontend UI and aligns with backend ApiMessages.
 */
export const ApiMessages = {
  Forbidden: {
    summary: 'Access Denied',
    detail: 'You do not have permission to perform this action.'
  },

  RateLimit: {
    summary: 'Slow Down',
    detail: 'You are sending requests too fast. Please wait a moment and try again.'
  },
  NotFound: {
    summary: 'Not Found',
    detail: 'The requested resource was not found or you lack permission to view it.'
  },
  ServerError: {
    summary: 'Server Error',
    detail: 'An unexpected error occurred. Please try again later.'
  },
  CannotRemoveLastAdmin: 'Cannot remove the last administrator from the workspace.',
  UserAlreadyMember: 'This user is already a member of this workspace.',
  PlanLimitExceeded: {
    summary: 'Plan Limit Exceeded',
    detail: 'Your workspace has reached its subscription resource limit. Please upgrade your plan to proceed.'
  },
  CheckoutSuccess: {
    summary: 'Payment Successful',
    detail: 'Your subscription has been activated successfully.'
  },
  CheckoutCancelled: {
    summary: 'Checkout Cancelled',
    detail: 'The checkout process was cancelled. No charges were made.'
  },
  CheckoutFailed: {
    summary: 'Checkout Failed',
    detail: 'Unable to initiate checkout session. Please try again.'
  },
  PortalFailed: {
    summary: 'Portal Error',
    detail: 'Unable to open billing portal. Please try again.'
  },
  SubscriptionUpdated: {
    summary: 'Subscription Updated',
    detail: 'Your subscription plan has been updated successfully.'
  },
  SubscriptionUpdateFailed: {
    summary: 'Update Failed',
    detail: 'Could not change the subscription plan. Please try again.'
  },
  AutoRenewUpdated: {
    summary: 'Auto-Pay Updated',
    detail: 'Subscription auto-renewal preference updated successfully.'
  },
  AutoRenewFailed: {
    summary: 'Auto-Pay Update Failed',
    detail: 'Failed to update auto-renewal settings. Please ensure an active mandate exists.'
  },
  CurrencyUpdated: {
    summary: 'Currency Updated',
    detail: (code: string) => `Workspace default billing currency changed to ${code}.`
  },
  CurrencyUpdateFailed: {
    summary: 'Update Failed',
    detail: 'Failed to update workspace currency. Please try again.'
  },
  SubscriptionQuotaFailed: {
    summary: 'Failed to Load Quotas',
    detail: 'Failed to retrieve subscription quotas. Please try again.'
  },
  DocumentUploaded: {
    summary: 'Success',
    detail: 'Document uploaded successfully'
  },
  DocumentDeleted: {
    summary: 'Success',
    detail: 'Document deleted successfully'
  },
  DocumentDeleteFailed: {
    summary: 'Error',
    detail: 'Failed to delete document'
  },
  EmployeeRemoved: {
    summary: 'Success',
    detail: 'Employee removed successfully'
  },
  EmployeeRemoveFailed: {
    summary: 'Error',
    detail: 'Failed to remove employee'
  },
  BrandingSaved: {
    summary: 'Saved!',
    detail: 'Branding changes applied to all users.'
  },
  BrandingSaveFailed: {
    summary: 'Error',
    detail: 'Failed to save branding.'
  },
  InvitationAccepted: {
    summary: 'Success',
    detail: 'Invitation accepted successfully'
  },
  InvitationAcceptFailed: {
    summary: 'Error',
    detail: 'Failed to accept invitation'
  },
  InvitationRejected: {
    summary: 'Rejected',
    detail: 'Invitation rejected successfully'
  },
  InvitationRejectFailed: {
    summary: 'Error',
    detail: 'Failed to reject invitation'
  },
  ComingSoon: {
    summary: 'Coming Soon',
    detail: 'This feature will be available in a future update.'
  },
  ExportStarted: {
    summary: 'Export Started',
    detail: 'Your export is being generated and will download shortly.'
  },
  ShareLinkCopied: {
    summary: 'Link Copied',
    detail: 'Shareable conversation link copied to clipboard.'
  },
  ShareLinkFailed: {
    summary: 'Share Failed',
    detail: 'Failed to generate share link.'
  },
  DocumentReady: {
    summary: 'Document Ready',
    detail: 'The document is now indexed and ready for search.'
  },
  DocumentProcessingFailed: {
    summary: 'Processing Failed',
    detail: 'Processing was interrupted before the document could be indexed. Please try uploading the file again.'
  },
  UploadFailed: {
    summary: 'Upload Error',
    detail: 'Failed to upload document. Please verify file type and size.'
  },
  InvitationSent: {
    summary: 'Invitation Sent',
    detail: 'Invitation link has been sent successfully.'
  },
  InvitationSendFailed: {
    summary: 'Invitation Failed',
    detail: 'Failed to send invitation. Please try again.'
  },
  AuditLogsLoadFailed: {
    summary: 'Error',
    detail: 'Failed to load audit logs. Please try again.'
  },
  SavedAnswersLoadFailed: {
    summary: 'Error',
    detail: 'Failed to load saved answers. Please try again.'
  },
  ExportFailed: {
    summary: 'Export Failed',
    detail: 'Export failed. Please try again.'
  },
  InvalidShareToken: 'Invalid share link: no token provided.',
  SharedConversationNotFound: 'This conversation link is either invalid, expired, or belongs to another workspace.',
  ChunkMissing: 'This citation does not have an associated chunk ID.',
  ChunkPreviewFailed: 'Failed to load document preview. You might not have permission to view it or it may have been deleted.',
  SignInIncomplete: 'Sign-in could not be completed. Returning to sign in...',
  InvitationReceived: {
    summary: 'New Invitation',
    detail: (tenantName: string) => `You have been invited to join ${tenantName}!`
  },
  InvalidInvitation: 'Invalid invitation link.',
  InvitationAlreadyAccepted: 'This invitation has already been accepted or is no longer valid.',
  InvitationExpired: 'This invitation link has expired.',
  InvitationInvalidOrMissing: 'This invitation is invalid or does not exist.',
  ExtractionServiceNotConfigured: 'Document processing requires an AI extraction service to be configured.',
  CopilotUnavailable: 'Copilot is unavailable in this workspace.',
  CopilotStreamFailed: 'Failed to stream response from Copilot. Please try again.',
  CopilotRateLimited: 'You are sending messages too fast. Please wait a moment and try again.',
  SubscriptionDowngradeSuccess: {
    summary: 'Plan Updated',
    detail: (tier: string) => `Workspace plan successfully adjusted to ${tier}.`
  },
  SubscriptionDowngradeFailed: {
    summary: 'Update Failed',
    detail: 'Unable to downgrade plan at this time. Please contact support.'
  },
  SubscriptionCancelled: {
    summary: 'Subscription Cancelled',
    detail: 'Your subscription has been cancelled and will not renew.'
  },
  SubscriptionCancelFailed: {
    summary: 'Cancellation Failed',
    detail: 'Failed to cancel subscription. Please try again or contact support.'
  },
  CannotCancelFreePlan: {
    summary: 'Free Plan Active',
    detail: 'The Free Starter plan does not have an active subscription to cancel.'
  },
  CannotReactivateFreePlan: {
    summary: 'Free Plan Active',
    detail: 'The Free Starter plan does not have an active subscription to reactivate.'
  },
  SubscriptionReactivated: {
    summary: 'Subscription Active',
    detail: 'Your subscription renewal has been successfully resumed.'
  },
  SubscriptionReactivateFailed: {
    summary: 'Reactivation Failed',
    detail: 'Failed to reactivate subscription. Please try again.'
  },
  PaymentMethodUpdated: {
    summary: 'Payment Method',
    detail: 'Payment method updated successfully.'
  },
  SubscriptionPortalInfo: {
    summary: 'Billing Management',
    detail: 'Manage payment methods and billing information directly in this portal.'
  },
  InvoicePreparing: {
    summary: 'Preparing Invoice',
    detail: (num: string) => `Fetching ${num}...`
  },
  InvoiceDownloaded: {
    summary: 'Invoice Downloaded',
    detail: (num: string) => `Invoice ${num} downloaded successfully.`
  },
  InvoiceDownloadFailed: {
    summary: 'Download Failed',
    detail: 'Unable to download tax invoice at this time.'
  },
  BillingSettingsSaved: {
    summary: 'Settings Saved',
    detail: 'Billing contact details and tax preferences updated successfully.'
  },
  BillingSettingsSaveFailed: {
    summary: 'Save Failed',
    detail: 'Failed to update billing details. Please try again.'
  },
  SupportRequestSubmitted: {
    summary: 'Message Received',
    detail: 'Our dedicated enterprise billing team will contact you within 2 business hours.'
  },
  SupportEmailDraftOpened: {
    summary: 'Support Email Ready',
    detail: 'Your billing inquiry has been drafted to support@normora.io in your email client.'
  },
  WorkspaceContextMissing: {
    summary: 'Workspace Context Missing',
    detail: 'Unable to resolve the active workspace for this navigation action.'
  },
  AdminPrivilegesRequired: {
    summary: 'Administrator Privileges Required',
    detail: 'This section requires workspace administrator permissions.'
  },
  CheckingSignIn: 'Checking your sign-in...',
  LoadingWorkspace: 'Loading your workspace...',
  SecuringWorkspace: 'Securing your workspace...',
  ProfileLoadFailed: 'Unable to load your user profile. Please try again.',
  OrganizationCreateFailed: 'Failed to create organization. Please try again.',
  ConversationsLoadFailed: 'Could not load conversations.',
  ConversationLoadFailed: 'Could not load this conversation.',
  ConversationStartFailed: 'Could not start conversation.',
  ConversationStreamFailed: 'Something went wrong while streaming the response.',
  ConversationDeleteFailed: {
    summary: 'Delete Failed',
    detail: 'Could not delete this conversation. Please try again.'
  },
  ActionExecutionFailed: 'Execution failed. Please try again.',
  ActionAuthorizationFailed: 'Authorization failed. You lack permission to execute this action.',
  DocumentUploading: {
    summary: 'Uploading Document',
    detail: (fileName: string) => `Uploading ${fileName} to workspace knowledge base...`
  },
  DocumentUploadedProcessing: {
    summary: 'Document Uploaded',
    detail: (fileName: string) => `${fileName} uploaded and is being processed. You can ask questions once indexing completes.`
  },
  DocumentReadyDetail: (fileName: string) => `"${fileName}" is ready for AI search.`,
  DocumentProcessingFailedDetail: (fileName: string) => `"${fileName}" could not be processed. Please try uploading it again.`,
  DocumentUploadRejectedType: (fileName: string) => `"${fileName}" has an unsupported file type.`,
  DocumentUploadRejectedSize: (fileName: string) => `"${fileName}" exceeds the 50 MB size limit.`,
  DocumentUploadRejectedCount: 'Too many files selected at once.',
  DocumentsLoadFailed: 'Failed to load documents. Please try again.',
  EmployeesLoadFailed: 'Failed to load workspace members. Please try again.',
  DepartmentSaveFailed: 'Could not save department. Please try again.',
  DepartmentDeleteFailed: 'Failed to delete department. Please try again.',
  DepartmentsLoadFailed: 'Failed to load departments. Please try again.',
  UserGroupSaveFailed: 'Could not save user group. Please try again.',
  UserGroupAssignmentsLoadFailed: 'Failed to load group assignments. Please close and try again.',
  UserGroupAssignmentsSaveFailed: 'Failed to save assignments. Please try again.',
  UserGroupDeleteFailed: 'Failed to delete user group. Please try again.',
  UserGroupsLoadFailed: 'Failed to load user groups. Please try again.',
  RollingActivityInfo: {
    summary: 'Trailing Rolling Activity',
    detail: 'Historical trend metrics display the most recent 7-day rolling window.'
  },
  ManageAssignmentsInfo: {
    summary: 'User Assignments',
    detail: (name: string) => `Manage group & department assignments for ${name}.`
  },
  CsvExportEmpty: {
    summary: 'Export Notice',
    detail: 'No employee records currently available to export.'
  },
  CsvExportSuccess: {
    summary: 'Export Complete',
    detail: (count: number) => `Downloaded CSV report with ${count} visible member record${count === 1 ? '' : 's'}.`
  },
  ThemeSwitched: (nextMode: 'Light' | 'Dark') => `Switched to ${nextMode} mode`,
  SavedAnswerRemoveFailed: {
    summary: 'Update Failed',
    detail: 'Could not remove saved answer. Please try again.'
  },
  BillingUsageLoadFailed: 'Unable to load workspace subscription and quota metrics. Please try again.',
  BrandingUnsupportedFormat: {
    summary: 'Unsupported Format',
    detail: 'Please choose a PNG, JPG, WebP, or ICO image under 5 MB.'
  }
} as const;

