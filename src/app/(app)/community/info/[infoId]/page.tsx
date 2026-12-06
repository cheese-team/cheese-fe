'use client';

import { notFound, useParams } from 'next/navigation';

import { PostDetailAside, PostDetailAsideProfile } from '../../_components/PostDetailAside';
import Comment from '../../_components/Comment';
import { InfoDetailHeader } from '../_components';

import DownloadIcon from '@/assets/icons/common/download.svg';
import LikeOutlineIcon from '@/assets/icons/common/like-outline.svg';
import LikeFilledIcon from '@/assets/icons/common/like-filled.svg';
import { Button } from '@/components/common/Button';
import CommunityListState from '../../_components/CommunityListState';
import PostContent from '../../_components/PostDetail/PostContent';

import { ApiError } from '@/api/client';
import { useInfoPost } from '@/queries/community/useInfoPost';
import { useToggleInfoPostLike } from '@/queries/community/useToggleInfoPostLike';

import { shareUrl } from '@/lib/shareUrl';
import { decodeFileName } from '@/lib/decodeFileName';

import ShareIcon from '@/assets/icons/common/share.svg';

export default function InfoDetailPage() {
  const { infoId } = useParams<{ infoId: string }>();
  const { data: infoPost, error, isPending, refetch } = useInfoPost(infoId);
  const { mutate: toggleInfoPostLike, isPending: isLikePending } = useToggleInfoPostLike();

  if (error instanceof ApiError && error.status === 404) {
    notFound();
  }

  if (isPending) {
    return <CommunityListState type="loading" message="로딩 중..." />;
  }

  if (error || !infoPost) {
    return (
      <CommunityListState
        type="error"
        message="정보/자료공유 게시글을 불러오지 못했습니다."
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  return (
    <div className="mb-[50px] flex items-start gap-5">
      <section className="flex flex-1 flex-col gap-8 px-5">
        <InfoDetailHeader infoPost={infoPost} />

        <article className="flex flex-col gap-6">
          <PostContent content={infoPost.content} />

          {infoPost.tags.length > 0 && (
            <ul
              aria-label="게시글 태그"
              className="text-success flex flex-wrap gap-x-2 gap-y-1 text-[17px]"
            >
              {infoPost.tags.map((tag) => (
                <li key={tag}>#{tag}</li>
              ))}
            </ul>
          )}
        </article>

        <Comment category="info" postId={infoPost.id} postAuthorId={infoPost.author.userId} />
      </section>

      <PostDetailAside
        profile={<PostDetailAsideProfile author={infoPost.author} />}
        actions={
          <div className="flex w-full gap-2 px-3 py-10 pt-2">
            <Button
              variant="outlineGray"
              size={54}
              width={94.5}
              paddingX={16}
              className="gap-2 border-gray-400"
              aria-label="좋아요"
              aria-pressed={infoPost.isLiked}
              disabled={isLikePending}
              onClick={() => {
                if (isLikePending) return;
                toggleInfoPostLike({ infoId, isLiked: infoPost.isLiked });
              }}
            >
              {infoPost.isLiked ? (
                <LikeFilledIcon className="text-error-subtle w-[14px]" />
              ) : (
                <LikeOutlineIcon className="w-[14px] text-gray-500" />
              )}
              <span>{infoPost.likeCount}</span>
            </Button>

            <Button
              variant="outlineGray"
              size={54}
              width={131}
              className="border-secondary-600 text-secondary-600 gap-3 font-medium"
              onClick={() => {
                void shareUrl({
                  title: infoPost.title,
                  url: window.location.href,
                });
              }}
            >
              <ShareIcon className="h-7.5 w-4" />
              공유하기
            </Button>
          </div>
        }
      >
        {infoPost.attachmentUrl && (
          <div className="flex w-full flex-col gap-1 border-t border-gray-300 px-3 pt-10 text-[14px] leading-6 text-gray-600">
            <div className="font-medium">첨부파일</div>
            <div className="flex items-start gap-1">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                <DownloadIcon className="w-3" />
              </div>
              <a
                href={infoPost.attachmentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-gray-950 underline"
              >
                {decodeFileName(infoPost.attachmentFileName || '첨부파일')}
              </a>
            </div>
          </div>
        )}
      </PostDetailAside>
    </div>
  );
}
