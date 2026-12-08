import { useEffect, useMemo, useRef, useState } from "react";
import * as calloutIcons from "./callout-icons";
import * as card from "./card";
import * as charts from "./charts";
import * as collapsible from "./collapsible-section";
import * as controls from "./controls";
import * as dag from "./dag";
import * as diffView from "./diff-view";
import * as forms from "./forms";
import * as hooks from "./hooks";
import * as layout from "./layout";
import * as swatch from "./swatch";
import * as theme from "./theme";
import * as tokens from "./tokens";
import * as todoList from "./todo-list";
import * as typography from "./typography";
import * as usageBar from "./usage-bar";

export const canvasSdk = Object.assign(
  {
    useEffect,
    useMemo,
    useRef,
    useState,
  },
  tokens,
  theme,
  hooks,
  layout,
  typography,
  card,
  controls,
  charts,
  forms,
  diffView,
  dag,
  todoList,
  usageBar,
  swatch,
  collapsible,
  calloutIcons,
);
