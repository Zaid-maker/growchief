"use client";

import { Oval } from "react-loader-spinner";

import type { FC } from "react";

export const LoadingComponent: FC<{
  width?: number;
  height?: number;
}> = (props) => {
  return (
    <Oval
      color="#612bd3"
      secondaryColor="#612bd3"
      width={props.width || 100}
      height={props.height || 100}
    />
  );
};
