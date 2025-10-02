import { useState, useEffect, useCallback } from 'react';
import {
  CreateTrainingRequest,
  GetAllTrainingRequests,
  GetTrainingRequestById,
  UpdateTrainingRequestById,
  DeleteTrainingRequestById,
  ApproveTrainingRequest,
  RejectTrainingRequest,
} from '../../../services/trainingrequest';
import { useUserID } from '../../pub/decodetoken';
import { TrainingRequest } from '../../../interface/trainingrequest';

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface TrainingRequestWithStatus extends Omit<TrainingRequest, 'StatusID'> {
  status: RequestStatus;
  displayTitle: string;
  displayDescription: string;
  statusName: string;      // from Status.name
  statusNameTh: string;    // from Status.name_th
}

interface UseTrainingRequestsReturn {
  requests: TrainingRequestWithStatus[];
  loading: boolean;
  error: string | null;
  submitting: boolean;
  createRequest: (data: Omit<TrainingRequest, 'ID' | 'UserID' | 'CreatedAt' | 'UpdatedAt'>) => Promise<boolean>;
  updateRequest: (id: number, data: Partial<TrainingRequest>) => Promise<boolean>;
  deleteRequest: (id: number) => Promise<boolean>;
  approveRequest: (id: number) => Promise<boolean>;
  rejectRequest: (id: number) => Promise<boolean>;
  refreshRequests: () => Promise<void>;
  getRequestById: (id: number) => Promise<TrainingRequestWithStatus | null>;
}

// Convert backend Status to frontend RequestStatus
const normalizeStatus = (statusName: string): RequestStatus => {
  switch (statusName) {
    case 'pending': return 'pending';
    case 'approved': return 'approved';
    case 'rejected': return 'rejected';
    default: return 'pending';
  }
};

export const useTrainingRequests = (userId: number = 1): UseTrainingRequestsReturn => {
  const RawUserID = useUserID();
  const UserID = RawUserID ? parseInt(RawUserID) : undefined;
  const [requests, setRequests] = useState<TrainingRequestWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Fetch all requests
  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await GetAllTrainingRequests();

      if (response.status === 200 && response.data) {
        const requestsData = Array.isArray(response.data) ? response.data : [response.data];

        const mappedRequests: TrainingRequestWithStatus[] = requestsData.map((request: any) => ({
          ...request,
          status: normalizeStatus(request.Status?.name ?? ''),
          displayTitle: request.title,
          displayDescription: request.description,
          statusName: request.Status?.name ?? '',
          statusNameTh: request.Status?.name_th ?? '',
        }));

        // FIX: Actually set the requests data!
        setRequests(mappedRequests);
      } else {
        throw new Error(response.data?.message || 'Failed to fetch requests');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching training requests:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Create new request
  const createRequest = useCallback(async (data: { title: string; description: string }): Promise<boolean> => {
    try {
      setSubmitting(true);
      setError(null);

      const payload: TrainingRequest = {
          title: data.title,
          description: data.description,
          user_id: userId,
          status_id: 11,
          Status: {
              ID: 0,
              name: '',
              name_th: ''
          }
      };

      const response = await CreateTrainingRequest(payload);

      if (response.status === 200 || response.status === 201) {
        await fetchRequests();
        return true;
      } else {
        throw new Error(response.data?.message || 'Failed to create request');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create request');
      return false;
    } finally {
      setSubmitting(false);
    }
  }, [userId, fetchRequests]);

  // // Update request
  // const updateRequest = useCallback(async (id: number, data: Partial<TrainingRequest>): Promise<boolean> => {
  //   try {
  //     setError(null);

  //     const response = await UpdateTrainingRequestById(id, data as TrainingRequest);

  //     if (response.status === 200) {
  //       await fetchRequests();
  //       return true;
  //     } else {
  //       throw new Error(response.data?.message || 'Failed to update request');
  //     }
  //   } catch (err) {
  //     setError(err instanceof Error ? err.message : 'Failed to update request');
  //     return false;
  //   }
  // }, [fetchRequests]);
  
  // Update request
  const updateRequest = useCallback(async (id: number, data: Partial<TrainingRequest>): Promise<boolean> => {
    try {
      setError(null);

      // Create payload with required ID field
      const payload = {
        ID: id,
        user_id: data.user_id || 0,
        title: data.title || '',
        description: data.description || '',
        status_id: data.status_id || 0,
        Status: data.Status || { ID: 0, name: '', name_th: '' },
        ...data, // Override with actual data values
      } as any; // Type assertion to bypass the conflict

      const response = await UpdateTrainingRequestById(id, payload);

      if (response.status === 200) {
        await fetchRequests();
        return true;
      } else {
        throw new Error(response.data?.message || 'Failed to update request');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update request');
      return false;
    }
  }, [fetchRequests]);

  // Delete request
  const deleteRequest = useCallback(async (id: number): Promise<boolean> => {
    try {
      setError(null);

      const response = await DeleteTrainingRequestById(id);

      if (response.status === 200) {
        await fetchRequests();
        return true;
      } else {
        throw new Error(response.data?.message || 'Failed to delete request');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete request');
      return false;
    }
  }, [fetchRequests]);

  // Approve request
  const approveRequest = useCallback(async (id: number): Promise<boolean> => {
    try {
      setError(null);

      const response = await ApproveTrainingRequest(id);

      if (response.status === 200) {
        await fetchRequests();
        return true;
      } else {
        throw new Error(response.data?.message || 'Failed to approve request');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve request');
      return false;
    }
  }, [fetchRequests]);

  // Reject request
  const rejectRequest = useCallback(async (id: number): Promise<boolean> => {
    try {
      setError(null);

      const response = await RejectTrainingRequest(id);

      if (response.status === 200) {
        await fetchRequests();
        return true;
      } else {
        throw new Error(response.data?.message || 'Failed to reject request');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject request');
      return false;
    }
  }, [fetchRequests]);

  // Get request by ID
  const getRequestById = useCallback(async (id: number): Promise<TrainingRequestWithStatus | null> => {
    try {
      setError(null);

      const response = await GetTrainingRequestById(id);

      if (response.status === 200 && response.data) {
        const requestData = response.data.data || response.data;
        return {
          ...requestData,
          status: normalizeStatus(requestData.Status?.name ?? ''),
          displayTitle: requestData.title,
          displayDescription: requestData.description,
          statusName: requestData.Status?.name ?? '',
          statusNameTh: requestData.Status?.name_th ?? '',
        };
      } else {
        throw new Error(response.data?.message || 'Request not found');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch request');
      return null;
    }
  }, []);

  // Manual refresh
  const refreshRequests = useCallback(async () => {
    await fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return {
    requests,
    loading,
    error,
    submitting,
    createRequest,
    updateRequest,
    deleteRequest,
    approveRequest,
    rejectRequest,
    refreshRequests,
    getRequestById,
  };
};