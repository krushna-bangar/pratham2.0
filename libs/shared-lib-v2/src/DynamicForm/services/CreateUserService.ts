import API_ENDPOINTS from '../utils/API/APIEndpoints';
import { post, patch } from '../services/RestClient';
import { withEncryptedPassword } from '../../utils/passwordEncryption';
import {
  getRecaptchaToken,
  RECAPTCHA_SEND_MESSAGE_ACTION,
} from '../../utils/recaptcha';

//     const sortedFields = response?.data?.result.fields?.sort(
//       (a: { order: string }, b: { order: string }) =>
//         parseInt(a.order) - parseInt(b.order)
//     );
//     const formData = {
//       formid: response?.data?.result?.formid,
//       title: response?.data?.result?.title,
//       fields: sortedFields,
//     };
//     return formData;
//   } catch (error) {
//     console.error('error in getting cohort details', error);
//     // throw error;
//   }
// };

export const createUser = async (userData: any): Promise<any> => {
  const apiUrl: string = API_ENDPOINTS.accountCreate;
  try {
    const response = await post(apiUrl, await withEncryptedPassword(userData));
    return response?.data?.result;
  } catch (error) {
    console.error('error in getting cohort list', error);
    // throw error;
    return null;
  }
};

// Learner self-registration. signupToken (from verify-otp) proves the mobile
// passed OTP; the backend requires it in the x-signup-token header. Unlike
// createUser, errors are not swallowed: the caller needs to tell a failed or
// expired verification (HTTP 401) apart from other failures.
export const createLearnerAccount = async (
  userData: any,
  signupToken?: string
): Promise<any> => {
  const apiUrl: string = API_ENDPOINTS.accountCreate;
  const headers = signupToken ? { 'x-signup-token': signupToken } : {};
  const response = await post(
    apiUrl,
    await withEncryptedPassword(userData),
    headers
  );
  return response?.data?.result;
};

export const userNameExist = async (userData: any): Promise<any> => {
  const apiUrl: string = API_ENDPOINTS.suggestUsername;
  try {
    const response = await post(apiUrl, userData);
    return response?.data?.result;
  } catch (error) {
    console.error('error in getting in userNme exist', error);
    throw error;
  }
};

export const sendMessage = async (messageData: any): Promise<any> => {
  const apiUrl: string = API_ENDPOINTS.sendMessage;
  try {
    const captchaToken = await getRecaptchaToken(RECAPTCHA_SEND_MESSAGE_ACTION);
    const response = await post(apiUrl, { ...messageData, captchaToken });
    return response?.data?.result;
  } catch (error) {
    console.error('error in sending message', error);
    throw error;
  }
};

export const createCohort = async (userData: any): Promise<any> => {
  const apiUrl: string = API_ENDPOINTS.cohortCreate;
  try {
    const response = await post(apiUrl, userData);
    return response?.data?.result;
  } catch (error) {
    console.error('error in getting cohort list', error);
    // throw error;
  }
};
export interface UserDetailParam {
  userData?: object;

  customFields?: any;
}
export const updateUser = async (
  userId: string,
  { userData, customFields }: UserDetailParam
): Promise<any> => {
  const apiUrl: string = API_ENDPOINTS.userUpdate(userId);

  try {
    const response = await patch(apiUrl, { userData, customFields });
    return response;
  } catch (error) {
    console.error('error in fetching user details', error);
    return error;
  }
};

export const updateUserPLP = async (
  userId: string,
  { userData, customFields }: UserDetailParam
): Promise<any> => {
  const apiUrl: string = API_ENDPOINTS.userUpdate(userId);

  try {
    const response = await patch(
      apiUrl,
      { userData, customFields },
      { tenantid: localStorage.getItem('tenantId') }
    );
    return response;
  } catch (error) {
    console.error('error in fetching user details', error);
    return error;
  }
};
export interface userListParam {
  limit?: number;
  //  page: number;
  filters: {
    role?: string;
    tenantStatus?: string;
    states?: string;
    districts?: string;
    blocks?: string;
  };
  fields?: any;
  sort?: object;
  offset?: number;
  role?: string;
  customfields?: any;
}

export const HierarchicalSearchUserList = async ({
  limit,
  offset,
  filters,
  role,
  customfields,
  sort,
}: userListParam): Promise<any> => {
  const apiUrl: string = API_ENDPOINTS.hierarchialSearch; 

  const requestBody = {
    limit,
    offset,
    filters,
    role,
    customfields,
    sort,
  };

  try {
    const response = await post(apiUrl, requestBody);
    // console.log('response?.data?.result', response?.data?.result?.users);
    const result = response?.data?.result;
    let returnedResult = {totalCount : result?.totalCount, getUserDetails: result?.users};
    // console.log("returnedResult##", returnedResult)
    return returnedResult;
  } catch (error: any) {
    if (error.response) {
      if (error.response.status === 404) {
        return [];
      }
      console.error('API error:', error.response.status, error.response.data);
    } else {
      console.error('Network or unknown error:', error);
      console.error('error in getting user list', error);
    }
  }
};
