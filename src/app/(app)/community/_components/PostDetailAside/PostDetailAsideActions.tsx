'use client';

import { useState } from 'react';

import { Button } from '@/components/common/Button';

import ApplyModal from '../ApplyModal';

import { useCurrentUser } from '@/queries/auth/useCurrentUser';

import { formatLikeCount } from '@/lib/formatLikeCount';

import LikeOutlineIcon from '@/assets/icons/common/like-outline.svg';
import LikeFilledIcon from '@/assets/icons/common/like-filled.svg';
import ShareIcon from '@/assets/icons/common/contact.svg';

import type {
  JobPost,
  JobPostDetail,
  GroupPost,
  GroupPostDetail,
} from '@/types/community/community';

type PostDetailAsideActionsProps = {
  post: JobPost | JobPostDetail | GroupPost | GroupPostDetail;
  isClosed?: boolean;
  buttonText?: string;
  onToggleLike?: () => void;
  isLikePending?: boolean;
  onApply?: () => Promise<void>;
  isApplyPending?: boolean;
};

export default function PostDetailAsideActions({
  post,
  isClosed,
  buttonText = '지원하기',
  onToggleLike,
  isLikePending = false,
  onApply,
  isApplyPending = false,
}: PostDetailAsideActionsProps) {
  const { data: user } = useCurrentUser();
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [isLiked, setIsLiked] = useState(post.isLiked);

  const closedButtonText = 'apply' in post ? '채용 마감' : '모집 마감';

  const handleToggleLike = () => {
    if (isLikePending) return;

    if (onToggleLike) {
      onToggleLike();
      return;
    }

    setIsLiked((prev) => !prev);
  };

  const displayedIsLiked = onToggleLike ? post.isLiked : isLiked;
  const isApplied = post.isApplied;
  const isDirectJobApply = 'apply' in post && post.apply.type === 'direct';
  const isCompanyApplyRestricted = isDirectJobApply && user?.account.profileType === 'company';
  const isApplyRestricted = isDirectJobApply && user?.account.profileType !== 'personal';

  const handleApplyClick = () => {
    if (isClosed || isApplyPending || isApplied || isApplyRestricted) return;
    if ('apply' in post) {
      if (post.apply.type === 'homepage') {
        window.open(post.apply.url, '_blank', 'noopener,noreferrer');
        return;
      }
    }

    setIsApplyModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outlineGray"
        onClick={handleToggleLike}
        disabled={isLikePending}
        size={54}
        fullWidth
        className="gap-1 border-gray-400"
      >
        {displayedIsLiked ? (
          <LikeFilledIcon className="text-error-subtle w-[14px]" />
        ) : (
          <LikeOutlineIcon className="w-[14px] text-gray-500" />
        )}
        <span className="text-gray-500">{formatLikeCount(post.likeCount)}</span>
      </Button>

      {onApply && (
        <Button
          disabled={isClosed || isApplyPending || isApplied || isApplyRestricted}
          onClick={handleApplyClick}
          size={54}
          className="gap-3"
        >
          <ShareIcon className="h-[13px]" />
          {isApplied
            ? '지원 완료'
            : isClosed
              ? closedButtonText
              : isApplyPending
                ? '지원 중...'
                : buttonText}
        </Button>
      )}

      {onApply && isCompanyApplyRestricted && (
        <p className="text-center text-[14px] text-gray-600">개인회원만 지원할 수 있습니다.</p>
      )}

      {onApply && (
        <ApplyModal
          post={post}
          isOpen={isApplyModalOpen && !isApplyRestricted}
          onClose={() => setIsApplyModalOpen(false)}
          onApply={onApply}
          isApplyPending={isApplyPending}
          isApplied={post.isApplied}
        />
      )}
    </div>
  );
}
