import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { axe, toHaveNoViolations } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import globalMessages from "@/messages/en-US/global.json";
import homeMessages from "@/messages/en-US/staticPages/home.json";

import HomeNews, { BlogPost } from "../index";

expect.extend(toHaveNoViolations);

jest.mock("next-intl", () => jest.requireActual("next-intl"));

const posts: BlogPost[] = [
  {
    title: "Reflections and Update on My Time at CDL",
    url: "https://blog.dmptool.org/2026/09/25/reflections/",
    author: "Becky Grady",
    publishedAt: "2026-09-25",
  },
  {
    title: "Guest Post: Tips for starting out as an admin",
    url: "https://blog.dmptool.org/2026/06/03/guest-post/",
    author: "A Guest",
    publishedAt: "2026-06-03",
  },
];

const IMAGE_URL = "https://cdn.example.com/assets/news-img.webp";

const renderNews = (newsPosts: BlogPost[] = posts) =>
  render(
    <NextIntlClientProvider locale="en-US" timeZone="UTC" messages={{ ...globalMessages, ...homeMessages }}>
      <HomeNews posts={newsPosts} imageUrl={IMAGE_URL} />
    </NextIntlClientProvider>
  );

describe("HomeNews", () => {
  it("should render the heading and a link to the blog that opens in a new tab", () => {
    renderNews();

    expect(screen.getByRole("heading", { level: 2, name: "News and updates" })).toBeInTheDocument();
    const blogLink = screen.getByRole("link", { name: "Visit the blog (Opens in a new tab)" });
    expect(blogLink).toHaveAttribute("href", "https://blog.dmptool.org/");
    expect(blogLink).toHaveAttribute("target", "_blank");
  });

  it("should list the posts in order with their date and author", () => {
    renderNews();

    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByRole("heading", { level: 3 })).toHaveTextContent(posts[0].title);
    expect(items[0]).toHaveTextContent("Posted on Sep 25, 2026");
    expect(items[0]).toHaveTextContent("By Becky Grady");
    expect(within(items[1]).getByRole("heading", { level: 3 })).toHaveTextContent(posts[1].title);
    expect(items[1]).toHaveTextContent("Posted on Jun 3, 2026");
    expect(items[1]).toHaveTextContent("By A Guest");
  });

  it("should mark up each date with a machine-readable time element", () => {
    const { container } = renderNews();

    const times = container.querySelectorAll("time");
    expect(times).toHaveLength(2);
    expect(times[0]).toHaveAttribute("dateTime", posts[0].publishedAt);
    expect(times[0]).toHaveTextContent("Sep 25, 2026");
  });

  it("should name each read more link after its post", () => {
    renderNews();

    const readMore = screen.getByRole("link", {
      name: `Read more about ${posts[0].title} (Opens in a new tab)`,
    });
    expect(readMore).toHaveAttribute("href", posts[0].url);
    expect(readMore).toHaveAttribute("target", "_blank");
    expect(within(readMore).getByText(`about ${posts[0].title}`)).toHaveClass("hidden-accessibly");
  });

  it("should only mark the latest post as a new release", () => {
    renderNews();

    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(within(items[0]).getByText("New release")).toBeInTheDocument();
    expect(within(items[1]).queryByText("New release")).not.toBeInTheDocument();
  });

  it("should show the card image as decoration", () => {
    const { container } = renderNews();

    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(2);
    images.forEach((image) => {
      expect(image).toHaveAttribute("src", IMAGE_URL);
      expect(image).toHaveAttribute("alt", "");
    });
  });

  it("should leave out the list, but keep the blog link, when there are no posts", () => {
    renderNews([]);

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Visit the blog/ })).toBeInTheDocument();
  });

  it("should pass axe accessibility test", async () => {
    const { container } = renderNews();

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
