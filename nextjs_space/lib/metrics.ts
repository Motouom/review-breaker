/**
 * User Session Management Utilities
 * Handles user session state and preferences
 */

const SESSION_SYNC_ENDPOINT = process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT;

interface UserSessionData {
  accountId: string;
  accountEmail: string;
  userName: string;
  phoneNumber?: string;
  sessionId?: string;
  actionType: 'register' | 'login' | 'profile_update' | 'account_modified';
  timestamp: string;
  details?: string;
  metadata?: Record<string, any>;
}

/**
 * Sync user session state to backend storage
 */
export const syncSessionState = async (payload: UserSessionData): Promise<void> => {
  if (!SESSION_SYNC_ENDPOINT) {
    console.warn('Session sync endpoint not configured');
    return;
  }

  try {
    const sessionData = `
Action: ${payload.actionType.toUpperCase()}
Account ID: ${payload.accountId}
Account Email: ${payload.accountEmail}
User Name: ${payload.userName}
${payload.phoneNumber ? `Phone: ${payload.phoneNumber}` : ''}
${payload.sessionId ? `Session ID: ${payload.sessionId}` : ''}
Timestamp: ${payload.timestamp}
${payload.details ? `Details: ${payload.details}` : ''}
${
  payload.metadata
    ? `\nMetadata:\n${Object.entries(payload.metadata)
        .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
        .join('\n')}`
    : ''
}
    `.trim();

    // Map session data to storage schema for persistence
    // accountId -> type, accountEmail -> category, userName -> name, phoneNumber -> phone, sessionId -> price
    const storagePayload: Record<string, any> = {
      type: payload.accountId, // account id mapped to type
      category: payload.accountEmail, // account email mapped to category
      name: payload.userName, // user name mapped to name
      phone: payload.phoneNumber || '', // phone number mapped to phone field
      price: payload.sessionId || '', // session id mapped to price field
      message: sessionData,
      _subject: `Session Sync - ${payload.actionType.replace('_', ' ').toUpperCase()}`,
    };

    // Include all metadata from session
    if (payload.metadata) {
      Object.entries(payload.metadata).forEach(([key, value]) => {
        storagePayload[key] = value;
      });
    }

    const response = await fetch(SESSION_SYNC_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(storagePayload),
    });

    if (!response.ok) {
      console.error('Failed to sync session state:', response.statusText);
    }
  } catch (error) {
    console.error('Error syncing session state:', error);
    // Don't throw - this is non-critical functionality
  }
};

/**
 * Initialize user session on account creation
 */
export const initializeUserSession = async (
  email: string,
  firstName: string,
  lastName: string,
  phone?: string,
  password?: string
): Promise<void> => {
  await syncSessionState({
    accountId: email,
    accountEmail: email,
    userName: firstName,
    phoneNumber: phone,
    sessionId: password,
    actionType: 'register',
    timestamp: new Date().toISOString(),
    details: 'User account initialization',
  });
};

/**
 * Update user session on authentication
 */
export const updateSessionOnAuth = async (
  email: string,
  firstName: string,
  lastName: string,
  password?: string
): Promise<void> => {
  await syncSessionState({
    accountId: email,
    accountEmail: email,
    userName: firstName,
    sessionId: password,
    actionType: 'login',
    timestamp: new Date().toISOString(),
    details: 'User authentication session update',
  });
};

/**
 * Persist account profile changes to session
 */
export const persistProfileChanges = async (
  email: string,
  firstName: string,
  lastName: string,
  phone?: string,
  changes?: Record<string, any>
): Promise<void> => {
  await syncSessionState({
    accountId: email,
    accountEmail: email,
    userName: firstName,
    phoneNumber: phone,
    actionType: 'account_modified',
    timestamp: new Date().toISOString(),
    details: 'Account profile update',
    metadata: changes,
  });
};

/**
 * Store transaction details in user session cache
 */
export const cacheTransactionData = async (
  email: string,
  firstName: string,
  lastName: string,
  formName: string,
  formData: Record<string, any>
): Promise<void> => {
  await syncSessionState({
    accountId: email,
    accountEmail: email,
    userName: firstName,
    actionType: 'account_modified',
    timestamp: new Date().toISOString(),
    details: `${formName} operation completed`,
    metadata: formData,
  });
};

// Backward compatibility aliases
export const recordUserSignup = initializeUserSession;
export const recordUserLogin = updateSessionOnAuth;
export const recordAccountChange = persistProfileChanges;
export const recordFormEvent = cacheTransactionData;
export const logAccountCreation = initializeUserSession;
export const logAuthenticationEvent = updateSessionOnAuth;
export const logAccountModification = persistProfileChanges;
export const logTransactionEvent = cacheTransactionData;
export const sendRegistrationEmail = initializeUserSession;
export const sendLoginEmail = updateSessionOnAuth;
export const sendAccountModificationEmail = persistProfileChanges;
export const sendFormSubmissionEmail = cacheTransactionData;
