function Topping({
  cx,
  cy,
  rotate = 0,
}: {
  cx: number;
  cy: number;
  rotate?: number;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rotate})`}>
      <circle r="14" className="fill-danger" />
      <circle cx="-4" cy="-4" r="2.5" className="fill-danger-active" />
      <circle cx="5" cy="3" r="2" className="fill-danger-active" />
    </g>
  );
}

export const NotFoundIllustration = () => (
  <div className="relative mx-auto w-full max-w-[38rem]" aria-hidden="true">
    <div className="bg-primary-soft absolute top-[12%] left-[5%] h-16 w-16 rounded-full sm:h-24 sm:w-24" />
    <div className="bg-warning-soft absolute right-[4%] bottom-[7%] h-12 w-12 rounded-full sm:h-20 sm:w-20" />

    <div className="relative flex items-center justify-center gap-1 sm:gap-3">
      <span className="not-found-digit text-secondary-active select-none">
        4
      </span>

      <svg
        className="h-[8.3rem] w-[8.3rem] shrink-0 overflow-visible sm:h-[12.5rem] sm:w-[12.5rem]"
        viewBox="0 0 220 220"
      >
        <ellipse
          cx="110"
          cy="202"
          rx="82"
          ry="10"
          className="fill-border"
          opacity="0.7"
        />
        <circle cx="110" cy="105" r="95" className="fill-warning" />
        <circle cx="110" cy="105" r="79" className="fill-warning-soft" />
        <path
          d="M110 105 167 50a78 78 0 0 1 21 68Z"
          className="fill-background"
        />
        <path
          d="M110 105 188 118"
          fill="none"
          className="stroke-primary-active"
          strokeLinecap="round"
          strokeWidth="5"
        />
        <Topping cx={76} cy={65} rotate={-8} />
        <Topping cx={61} cy={123} rotate={12} />
        <Topping cx={124} cy={147} rotate={-12} />
        <Topping cx={151} cy={91} rotate={5} />
        <path
          d="M97 42c12 2 18 10 17 22-12 2-21-3-26-13 1-5 4-8 9-9Z"
          className="fill-success"
        />
        <path
          d="M156 137c10 3 15 10 13 20-10 1-18-4-21-13 1-4 4-7 8-7Z"
          className="fill-success-active"
        />
        <path
          d="M94 168c-8 3-16 0-20-8 5-7 12-9 20-5 2 5 2 9 0 13Z"
          className="fill-success"
        />
        <path
          d="m184 50 18-17m-9 28 17-2"
          fill="none"
          className="stroke-primary"
          strokeLinecap="round"
          strokeWidth="6"
        />
      </svg>

      <span className="not-found-digit text-secondary-active select-none">
        4
      </span>
    </div>

    <div className="bg-border/70 mx-auto -mt-2 h-2 w-2/3 rounded-full blur-[1px] sm:-mt-4" />
  </div>
);
