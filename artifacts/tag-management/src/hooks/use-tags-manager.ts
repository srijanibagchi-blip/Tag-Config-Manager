import { useQueryClient } from "@tanstack/react-query";
import { 
  useCreateTag, 
  useUpdateTag, 
  useDeleteTag, 
  useApproveTag, 
  useRejectTag,
  useAddTagUsers,
  useRemoveTagUsers,
  useBulkUploadTagUsers,
  getListTagsQueryKey,
  getGetTagQueryKey,
  getGetTagUsersQueryKey,
  getListPendingApprovalsQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

/**
 * Wrapper hook to handle standard API mutations with automatic 
 * TanStack query invalidation and toast notifications.
 */
export function useTagsManager() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const invalidateLists = () => {
    queryClient.invalidateQueries({ queryKey: getListTagsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListPendingApprovalsQueryKey() });
  };

  const createTag = useCreateTag({
    mutation: {
      onSuccess: () => {
        toast({ title: "Success", description: "Tag created successfully." });
        invalidateLists();
      },
      onError: (error: any) => {
        toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to create tag." });
      }
    }
  });

  const updateTag = useUpdateTag({
    mutation: {
      onSuccess: (data, variables) => {
        toast({ title: "Success", description: "Tag updated successfully." });
        queryClient.invalidateQueries({ queryKey: getGetTagQueryKey(variables.tagId) });
        invalidateLists();
      },
      onError: (error: any) => {
        toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to update tag." });
      }
    }
  });

  const deleteTag = useDeleteTag({
    mutation: {
      onSuccess: () => {
        toast({ title: "Success", description: "Tag deleted successfully." });
        invalidateLists();
      },
      onError: (error: any) => {
        toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to delete tag." });
      }
    }
  });

  const approveTag = useApproveTag({
    mutation: {
      onSuccess: () => {
        toast({ title: "Approved", description: "Tag has been approved and is now live." });
        invalidateLists();
      },
      onError: (error: any) => {
        toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to approve tag." });
      }
    }
  });

  const rejectTag = useRejectTag({
    mutation: {
      onSuccess: () => {
        toast({ title: "Rejected", description: "Tag has been rejected." });
        invalidateLists();
      },
      onError: (error: any) => {
        toast({ variant: "destructive", title: "Error", description: error?.message || "Failed to reject tag." });
      }
    }
  });

  const addUsers = useAddTagUsers({
    mutation: {
      onSuccess: (_, variables) => {
        toast({ title: "Users Added", description: "Users successfully mapped to tag." });
        queryClient.invalidateQueries({ queryKey: getGetTagUsersQueryKey(variables.tagId) });
        invalidateLists();
      }
    }
  });

  const removeUsers = useRemoveTagUsers({
    mutation: {
      onSuccess: (_, variables) => {
        toast({ title: "Users Removed", description: "Selected users have been unmapped." });
        queryClient.invalidateQueries({ queryKey: getGetTagUsersQueryKey(variables.tagId) });
        invalidateLists();
      }
    }
  });

  const bulkUpload = useBulkUploadTagUsers({
    mutation: {
      // Don't auto-toast here as this is often used for validation step
    }
  });

  return {
    createTag,
    updateTag,
    deleteTag,
    approveTag,
    rejectTag,
    addUsers,
    removeUsers,
    bulkUpload
  };
}
