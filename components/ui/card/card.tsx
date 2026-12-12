"use client";

import {
  Box,
  Card as MantineCard,
  type CardProps as MantineCardProps,
} from "@mantine/core";
import {
  useCallback,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

import {
  PRODUCT_BADGE_LABELS,
  type ProductBadge,
} from "@/api-contracts/products";
import { cn, interactiveTransitionClassName } from "@/lib/class-names";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/images/config";
import { Badge } from "../badge";
import { Button } from "../button";

export type AppCardImageProps = Omit<
  ComponentPropsWithoutRef<"img">,
  "alt" | "className" | "src"
>;

export type AppCardProps = Omit<MantineCardProps, "children" | "title"> & {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  price?: ReactNode;
  originalPrice?: ReactNode;
  badge?: ProductBadge | null;
  discountPercent?: number;
  status?: ReactNode;
  actionLabel?: ReactNode;
  actionDisabled?: boolean;
  imageAlt?: string;
  imageLabel?: ReactNode;
  imageProps?: AppCardImageProps;
  imageSrc?: string;
  onAction?: () => void;
  onClick?: ComponentPropsWithoutRef<"article">["onClick"];
};

type CardImageProps = Pick<
  AppCardProps,
  "imageAlt" | "imageLabel" | "imageProps" | "imageSrc"
>;

function CardImage({
  imageAlt,
  imageLabel,
  imageProps,
  imageSrc,
}: CardImageProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    "loading"
  );
  const { onError, onLoad, ...imgProps } = imageProps ?? {};
  const checkCachedImage = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.currentSrc) {
      setStatus(image.naturalWidth > 0 ? "loaded" : "error");
    }
  }, []);

  return (
    <>
      {status !== "loaded" && (
        <Box
          alt=""
          className="pointer-events-none absolute inset-0 size-full object-contain"
          component="img"
          height={240}
          src={PRODUCT_IMAGE_PLACEHOLDER}
          width={240}
        />
      )}
      {(!imageSrc || status === "error") && (
        <span className="sr-only">{imageLabel ?? "Фото пока нет"}</span>
      )}
      {imageSrc && (
        <Box
          alt={imageAlt ?? ""}
          className={cn(
            "absolute inset-0 size-full rounded-xl object-contain motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover/card:-translate-y-1",
            status !== "loaded" && "invisible"
          )}
          component="img"
          loading="lazy"
          src={imageSrc}
          {...imgProps}
          onError={(event) => {
            setStatus("error");
            onError?.(event);
          }}
          onLoad={(event) => {
            setStatus("loaded");
            onLoad?.(event);
          }}
          ref={checkCachedImage}
        />
      )}
    </>
  );
}

export function Card({
  actionDisabled,
  actionLabel,
  badge,
  className,
  description,
  discountPercent,
  imageAlt,
  imageLabel,
  imageProps,
  imageSrc,
  onAction,
  originalPrice,
  price,
  status,
  title,
  ...props
}: AppCardProps) {
  const hasDiscount = originalPrice != null && price != null;
  const hasAction = Boolean(onAction || actionLabel);
  const canInteract = !actionDisabled && (price != null || hasAction);

  return (
    <MantineCard
      className={cn(
        "text-text group/card flex h-full flex-col items-center gap-3 overflow-visible bg-transparent text-center",
        canInteract && "cursor-pointer",
        className
      )}
      component="article"
      padding={0}
      {...props}
    >
      <div className="relative aspect-square w-full max-w-64">
        <CardImage
          imageAlt={imageAlt}
          imageLabel={imageLabel}
          imageProps={imageProps}
          imageSrc={imageSrc}
          key={JSON.stringify([
            imageSrc,
            imageProps?.srcSet,
            imageProps?.sizes,
          ])}
        />
        {(badge || hasDiscount) && (
          <div className="absolute inset-x-1 top-1 flex flex-wrap items-start gap-1 text-left sm:inset-x-2 sm:top-2">
            {badge && (
              <Badge
                className="text-label min-h-6"
                size="md"
                tone={badge === "NEW" ? "primary" : "warning"}
              >
                {PRODUCT_BADGE_LABELS[badge]}
              </Badge>
            )}
            {hasDiscount && (
              <Badge className="text-label min-h-6" size="md" tone="danger">
                {discountPercent ? `−${discountPercent}%` : "Скидка"}
              </Badge>
            )}
          </div>
        )}
      </div>

      <div className="grid w-full gap-1">
        <h3 className="text-text text-h6 sm:text-h5 m-0 wrap-break-word">
          {title}
        </h3>
        {description ? (
          <p className="text-muted text-body-sm m-0">{description}</p>
        ) : null}
      </div>

      {(price != null || hasAction || status) && (
        <div className="mt-auto grid justify-items-center gap-1">
          {hasDiscount && (
            <del className="text-text after:bg-primary/75 text-body-sm relative tabular-nums no-underline after:pointer-events-none after:absolute after:-inset-x-0.5 after:top-1/2 after:h-0.5 after:-translate-y-1/2 after:-rotate-12">
              <span className="sr-only">Старая цена </span>
              {originalPrice}
            </del>
          )}
          {hasAction ? (
            <Button
              aria-label={
                price != null && typeof actionLabel === "string"
                  ? actionLabel
                  : undefined
              }
              className={cn(
                "shadow-none not-disabled:not-data-disabled:not-data-loading:hover:shadow-none not-disabled:not-data-disabled:not-data-loading:active:shadow-none",
                "enabled:hover:bg-primary-soft enabled:hover:text-text enabled:active:bg-primary/22 enabled:active:text-text"
              )}
              disabled={actionDisabled}
              onClick={onAction}
              size="sm"
              variant="dark"
            >
              {price ?? actionLabel}
            </Button>
          ) : price != null ? (
            <span
              className={cn(
                "bg-surface-muted text-text text-label sm:text-label-lg inline-flex min-h-10 items-center rounded-full px-4 tabular-nums sm:px-5",
                canInteract &&
                  "group-hover/card:bg-primary/18 group-active/card:bg-primary/28",
                interactiveTransitionClassName
              )}
            >
              {price}
            </span>
          ) : (
            status
          )}
        </div>
      )}
    </MantineCard>
  );
}
