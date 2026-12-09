import { Button } from '@/components/common/Button';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { dropdownContentStyle, dropdownOptionStyle } from '@/components/common/styles/dropdown';
import type { Option } from '@/types/option';
import { DocumentLinkItemList } from '@/components/common/DocumentLink';

import { cn } from '@/lib/cn';

import type { ProfileDocument } from '@/types/profile';

type SettingItemProps = {
  label: string;
  value?: string;
  truncateValue?: boolean;
  document?: ProfileDocument;
  urlLabel?: string;
  icon?: React.ReactNode;
  buttonIcon?: React.ReactNode;
  buttonIconPosition?: 'left' | 'right';
  buttonText?: string;
  buttonClassName?: string;
  disabled?: boolean;
  dropdown?: {
    value: string;
    options: readonly Option[];
    onChange: (value: string) => void;
  };
  onClick?: () => void;
};

export default function SettingItem({
  label,
  value,
  truncateValue = false,
  document,
  urlLabel,
  icon,
  buttonIcon,
  buttonIconPosition = 'left',
  buttonText,
  buttonClassName,
  disabled,
  dropdown,
  onClick,
}: SettingItemProps) {
  const hasDocument = Boolean(document?.fileUrl || document?.url);

  const button = (
    <Button
      variant="outlineLightGray"
      size={38}
      paddingX={8}
      className={cn('gap-1 tracking-[-0.02em]', buttonClassName)}
      disabled={disabled}
      onClick={onClick}
    >
      {buttonIcon && buttonIconPosition === 'left' && (
        <span className="inline-flex h-[30px] w-5 items-center justify-center">{buttonIcon}</span>
      )}
      {buttonText}
      {buttonIcon && buttonIconPosition === 'right' && (
        <span className="inline-flex items-center justify-center">{buttonIcon}</span>
      )}
    </Button>
  );

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 flex-1 items-center gap-[15px]">
        <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center text-gray-500">
          {icon}
        </span>

        <div className="min-w-0 text-[14px] leading-[30px] text-gray-700">
          <h3 className="font-bold">{label}</h3>

          {document ? (
            hasDocument ? (
              <DocumentLinkItemList document={document} urlLabel={urlLabel} />
            ) : (
              <span className="text-gray-500">{`${label}를 추가해주세요`}</span>
            )
          ) : (
            <span
              className={cn(
                'block',
                truncateValue ? 'truncate' : 'break-words whitespace-pre-wrap',
                !value && 'text-gray-500',
              )}
              title={truncateValue ? value : undefined}
            >
              {value || `${label} 정보를 설정해주세요`}
            </span>
          )}
        </div>
      </div>

      {dropdown ? (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>{button}</DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className={cn(dropdownContentStyle, 'z-[60] min-w-36')}
            >
              <DropdownMenu.RadioGroup
                value={dropdown.value}
                onValueChange={dropdown.onChange}
                className="flex flex-col gap-2"
              >
                {dropdown.options.map((option) => (
                  <DropdownMenu.RadioItem
                    key={option.value}
                    value={option.value}
                    disabled={disabled}
                    className={cn(
                      dropdownOptionStyle,
                      'data-[highlighted]:bg-gray-200 data-[state=checked]:bg-gray-200',
                    )}
                  >
                    {option.label}
                  </DropdownMenu.RadioItem>
                ))}
              </DropdownMenu.RadioGroup>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      ) : (
        button
      )}
    </div>
  );
}
