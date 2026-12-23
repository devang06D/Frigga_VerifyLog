export function getApiError(error) {
  if (error?.response?.data?.errors?.length) {
    return error.response.data.errors
      .map(item => {
        if (item.field) {
          return `${item.field}: ${item.message}`;
        }
        return item.message;
      })
      .join(", ");
  }

  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.code === "ECONNABORTED") {
    return "Request timed out. Please try again.";
  }

  if (error?.code === "ERR_CANCELED" || error?.name === "CanceledError") {
    return "";
  }

  if (!error?.response && error?.request) {
    return "Unable to connect to the VerifyLog server. Ensure the backend is running on port 5000.";
  }

  const status = error?.response?.status;
  if (status === 429) {
    return "Too many requests. Please wait a moment and try again.";
  }
  if (status === 403) {
    return "You do not have permission to perform this action.";
  }
  if (status === 404) {
    return "The requested resource could not be found.";
  }

  return "Something went wrong. Please try again.";
}

export function getApiErrorDetails(error) {
  return {
    message: getApiError(error),
    status: error?.response?.status ?? null,
    details: error?.response?.data?.details ?? null,
    errors: error?.response?.data?.errors ?? []
  };
}

export function isCanceledError(error) {
  return (
    error?.code === "ERR_CANCELED" ||
    error?.name === "CanceledError" ||
    error?.name === "AbortError"
  );
}
