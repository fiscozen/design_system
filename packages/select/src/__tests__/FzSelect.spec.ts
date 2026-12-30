import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import FzSelect from "../FzSelect.vue";
import { calculateContainerWidth } from "../common";

describe("FzSelect", () => {
  beforeEach(() => {
    window.IntersectionObserver = vi.fn().mockImplementation(function (
      this: any,
    ) {
      this.observe = vi.fn();
      this.unobserve = vi.fn();
      this.disconnect = vi.fn();
    });

    // Mock ResizeObserver for FzFloating component
    global.ResizeObserver = vi.fn().mockImplementation(function (this: any) {
      this.observe = vi.fn();
      this.unobserve = vi.fn();
      this.disconnect = vi.fn();
    });

    // Mock window.matchMedia for FzFloating component
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  describe("Rendering", () => {
    it("renders correctly with required props", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.html()).toBeTruthy();
      expect(wrapper.find('button[test-id="fzselect-opener"]').exists()).toBe(
        true,
      );
    });

    it("displays label when provided", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          label: "Test Select",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.html()).toContain("Test Select");
    });

    it("displays required asterisk when required is true", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          label: "Test Select",
          required: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.html()).toContain("Test Select *");
    });

    it("displays placeholder when no value is selected", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          placeholder: "Select an option",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.html()).toContain("Select an option");
    });

    it("displays selected option label when value is set", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.setProps({ modelValue: "option1" });
      expect(wrapper.html()).toContain("Option 1");
    });
  });

  describe("Falsy model values", () => {
    it("displays selected option label when modelValue is 0 (number)", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: undefined,
          placeholder: "Choose a number",
          options: [
            { value: 0, label: "Zero" },
            { value: 1, label: "One" },
          ],
        },
      });

      await wrapper.setProps({ modelValue: 0 });

      const opener = wrapper.find('button[test-id="fzselect-opener"]');
      expect(opener.text()).toContain("Zero");
      expect(opener.text()).not.toContain("Choose a number");
    });

    it("displays selected option label when modelValue is '' (empty string)", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: undefined,
          placeholder: "Pick one",
          options: [
            { value: "", label: "None selected explicitly" },
            { value: "a", label: "Alpha" },
          ],
        },
      });

      await wrapper.setProps({ modelValue: "" });

      const opener = wrapper.find('button[test-id="fzselect-opener"]');
      expect(opener.text()).toContain("None selected explicitly");
      expect(opener.text()).not.toContain("Pick one");
    });

    it("displays selected option label when modelValue is '0' (string) — regression guard", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: undefined,
          options: [
            { value: "0", label: "Zero string" },
            { value: "1", label: "One string" },
          ],
        },
      });

      await wrapper.setProps({ modelValue: "0" });

      const opener = wrapper.find('button[test-id="fzselect-opener"]');
      expect(opener.text()).toContain("Zero string");
    });

    it("shows placeholder when modelValue is undefined", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: undefined,
          placeholder: "Choose a number",
          options: [
            { value: 0, label: "Zero" },
            { value: 1, label: "One" },
          ],
        },
      });

      const opener = wrapper.find('button[test-id="fzselect-opener"]');
      expect(opener.text()).toContain("Choose a number");
      expect(opener.text()).not.toContain("Zero");
    });

    it("emits the falsy value when an option with value 0 is selected", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: undefined,
          options: [
            { value: 0, label: "Zero" },
            { value: 1, label: "One" },
          ],
        },
      });

      await wrapper.find('button[test-id="fzselect-opener"]').trigger("click");
      await wrapper.vm.$nextTick();

      const zeroOption = Array.from(
        document.querySelectorAll('button[role="option"]'),
      ).find((el) => el.textContent?.includes("Zero")) as
        | HTMLElement
        | undefined;
      expect(zeroOption).toBeDefined();
      zeroOption!.click();
      await wrapper.vm.$nextTick();

      const updates = wrapper.emitted("update:modelValue");
      expect(updates).toBeTruthy();
      expect(updates![updates!.length - 1]).toEqual([0]);
    });

    it("clears the selection (back to undefined) when re-selecting the option with value 0", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: 0,
          clearable: true,
          options: [
            { value: 0, label: "Zero" },
            { value: 1, label: "One" },
          ],
        },
      });

      await wrapper.find('button[test-id="fzselect-opener"]').trigger("click");
      await wrapper.vm.$nextTick();

      const zeroOption = Array.from(
        document.querySelectorAll('button[role="option"]'),
      ).find((el) => el.textContent?.includes("Zero")) as
        | HTMLElement
        | undefined;
      expect(zeroOption).toBeDefined();
      zeroOption!.click();
      await wrapper.vm.$nextTick();

      const updates = wrapper.emitted("update:modelValue");
      expect(updates).toBeTruthy();
      expect(updates![updates!.length - 1]).toEqual([undefined]);
    });
  });

  describe("Deprecated no-op props", () => {
    const options = [{ value: "option1", label: "Option 1" }];
    const disableEmitOnFocusWarning =
      "[FzSelect] The 'disableEmitOnFocus' prop is deprecated";
    const emptySearchNoFilterWarning =
      "[FzSelect] The 'emptySearchNoFilter' prop is deprecated";

    it("does not warn about disableEmitOnFocus when the prop is not passed", () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      mount(FzSelect, { props: { modelValue: "", options } });

      expect(warnSpy).not.toHaveBeenCalledWith(
        expect.stringContaining(disableEmitOnFocusWarning),
      );
    });

    it("does not warn about emptySearchNoFilter when the prop is not passed", () => {
      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      mount(FzSelect, { props: { modelValue: "", options } });

      expect(warnSpy).not.toHaveBeenCalledWith(
        expect.stringContaining(emptySearchNoFilterWarning),
      );
    });

    it.each([false, true])(
      "warns about disableEmitOnFocus when the prop is passed as %s",
      (disableEmitOnFocus) => {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

        mount(FzSelect, {
          props: { modelValue: "", options, disableEmitOnFocus },
        });

        expect(warnSpy).toHaveBeenCalledWith(
          expect.stringContaining(disableEmitOnFocusWarning),
        );
      },
    );

    it.each([false, true])(
      "warns about emptySearchNoFilter when the prop is passed as %s",
      (emptySearchNoFilter) => {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

        mount(FzSelect, {
          props: { modelValue: "", options, emptySearchNoFilter },
        });

        expect(warnSpy).toHaveBeenCalledWith(
          expect.stringContaining(emptySearchNoFilterWarning),
        );
      },
    );
  });

  describe("Environment Styling", () => {
    it("applies backoffice styling classes", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          environment: "backoffice",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.classes()).toContain("h-32");
      expect(button.classes()).toContain("text-base");
    });

    it("applies frontoffice styling classes", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          environment: "frontoffice",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.classes()).toContain("h-44");
      expect(button.classes()).toContain("text-lg");
    });

    it("defaults to frontoffice environment", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.classes()).toContain("h-44");
      expect(button.classes()).toContain("text-lg");
    });
  });

  describe("Error and Help States", () => {
    it("displays error slot when error prop is true", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          error: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
        slots: {
          error: "<div>Error message</div>",
        },
      });

      await wrapper.vm.$nextTick();
      expect(wrapper.html()).toContain("Error message");
    });

    it("displays helpText prop when no error slot or errorMessage is provided", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          helpText: "Help message",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();
      expect(wrapper.html()).toContain("Help message");
    });

    it("prioritizes error slot over help slot", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          error: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
        slots: {
          error: "<div>Error message</div>",
          help: "<div>Help message</div>",
        },
      });

      await wrapper.vm.$nextTick();
      // Error slot has priority over help slot
      expect(wrapper.html()).toContain("Error message");
      expect(wrapper.html()).not.toContain("Help message");
    });

    it("applies error styling classes when error is true", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          error: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.classes()).toContain("border-semantic-error-200");
    });
  });

  describe("Disabled State", () => {
    it("applies disabled styling classes when disabled is true", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          disabled: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.classes()).toContain("bg-grey-100");
      expect(button.classes()).toContain("text-grey-300");
      expect(button.classes()).toContain("cursor-not-allowed");
    });

    it("sets aria-disabled attribute when disabled", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          disabled: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.attributes("aria-disabled")).toBe("true");
    });

    it("prevents opening dropdown when disabled", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          disabled: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");

      expect(wrapper.vm.isOpen).toBe(false);
    });
  });

  describe("Icons", () => {
    it("renders left icon when leftIcon prop is provided", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          leftIcon: "bell",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.html()).toContain("bell");
    });

    it("renders right icon when rightIcon prop is provided", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          rightIcon: "xmark",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.html()).toContain("xmark");
    });

    it("renders right icon as button when rightIconButton is true and filterable is false", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          rightIcon: "xmark",
          rightIconButton: true,
          rightIconButtonVariant: "secondary",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();
      // When filterable is false, rightIconButton should be rendered
      // The icon should be present in the HTML (as part of FzIconButton)
      expect(wrapper.html()).toContain("xmark");
    });

    it("accepts rightIconButton prop when filterable is true (even though not shown)", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          rightIcon: "xmark",
          rightIconButton: true,
          rightIconButtonVariant: "secondary",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      // Props should be accepted without errors
      expect(wrapper.props("rightIconButton")).toBe(true);
      expect(wrapper.props("rightIconButtonVariant")).toBe("secondary");
    });
  });

  describe("Lazy Loading", () => {
    it("renders only the first batch of options initially", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          optionsToShow: 25,
          options: Array.from({ length: 100 }, (_, i) => ({
            value: `${i}`,
            label: `Option ${i}`,
          })),
        },
      });

      await wrapper.vm.$nextTick();
      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");

      await wrapper.vm.$nextTick();
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBe(25);
    });

    describe("when the list is taller than the loaded options", () => {
      const ROW_HEIGHT = 36;
      const layout = { listHeight: 0 };

      const isOptionsList = (element: Element) =>
        element.getAttribute("test-id") === "fzselect-options-container";
      const contentHeight = (element: Element) =>
        element.querySelectorAll('[role="option"]').length * ROW_HEIGHT;
      // Resolves the list's max-height as a browser does: `layout.listHeight` stands in for the
      // viewport space, which the max-height writes as calc(100vh - …), and every px term
      // outside that calc caps it further.
      const maxListHeight = (element: Element) => {
        const maxHeight = (element as HTMLElement).style.maxHeight;
        const pxTerms =
          maxHeight.replace(/calc\([^)]*\)/g, "").match(/[\d.]+px/g) ?? [];
        return Math.min(layout.listHeight, ...pxTerms.map(parseFloat));
      };

      const mountOpen = async (props: Record<string, unknown>) => {
        const wrapper = mount(FzSelect, {
          props: { modelValue: "", ...props },
        });
        await wrapper
          .find('button[test-id="fzselect-opener"]')
          .trigger("click");
        await flushPromises();
        return wrapper;
      };

      const optionsList = () =>
        document.querySelector(
          '[test-id="fzselect-options-container"]',
        ) as HTMLElement;
      const renderedOptionsCount = () =>
        document.querySelectorAll('button[role="option"]').length;

      const hundredOptions = Array.from({ length: 100 }, (_, i) => ({
        value: `${i}`,
        label: `Option ${i}`,
      }));

      // Lays the options list out as a browser does: every option row is ROW_HEIGHT tall and the
      // list grows with its rows up to `layout.listHeight`, then scrolls. jsdom has no layout
      // engine, so without this every height reads 0, and FzFloating, finding a zero-size
      // opener, never positions the panel nor reports it to calculateMaxHeight.
      beforeEach(() => {
        layout.listHeight = 1200;
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
          x: 0,
          y: 100,
          top: 100,
          bottom: 144,
          left: 0,
          right: 300,
          width: 300,
          height: 44,
          toJSON: () => ({}),
        });
        vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(
          function (this: Element) {
            return isOptionsList(this) ? contentHeight(this) : 0;
          },
        );
        vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(
          function (this: Element) {
            return isOptionsList(this)
              ? Math.min(contentHeight(this), maxListHeight(this))
              : 0;
          },
        );
        vi.spyOn(
          HTMLElement.prototype,
          "offsetHeight",
          "get",
        ).mockImplementation(function (this: HTMLElement) {
          return this.getAttribute("role") === "option" ? ROW_HEIGHT : 0;
        });
      });

      afterEach(() => {
        vi.restoreAllMocks();
      });

      it("caps the list at 382px by default, so on a tall window the first block already scrolls", async () => {
        await mountOpen({ options: hundredOptions });

        expect(optionsList().clientHeight).toBe(382);
        expect(renderedOptionsCount()).toBe(25);
        expect(optionsList().scrollHeight).toBeGreaterThan(
          optionsList().clientHeight,
        );
      });

      it("caps the list at 382px by default when it opens above the opener", async () => {
        vi.mocked(Element.prototype.getBoundingClientRect).mockReturnValue({
          x: 0,
          y: 1300,
          top: 1300,
          bottom: 1344,
          left: 0,
          right: 300,
          width: 300,
          height: 44,
          toJSON: () => ({}),
        });

        await mountOpen({ options: hundredOptions, position: "top-start" });

        expect(optionsList().clientHeight).toBe(382);
      });

      it("caps the list at the space above the opener when that is less than 382px", async () => {
        await mountOpen({ options: hundredOptions, position: "top-start" });

        // The stubbed opener starts 100px from the top of the viewport
        expect(optionsList().clientHeight).toBe(100);
      });

      it("lets floatingPanelMaxHeight replace the 382px default", async () => {
        await mountOpen({
          options: hundredOptions,
          floatingPanelMaxHeight: "1200px",
        });

        expect(optionsList().clientHeight).toBe(1200);
      });

      it("loads further blocks on open until the list can scroll", async () => {
        await mountOpen({
          options: hundredOptions,
          floatingPanelMaxHeight: "1200px",
        });

        expect(renderedOptionsCount()).toBe(50);
        expect(optionsList().scrollHeight).toBeGreaterThan(
          optionsList().clientHeight,
        );
      });

      it("stops loading on open once every option is rendered", async () => {
        await mountOpen({
          options: hundredOptions.slice(0, 30),
          floatingPanelMaxHeight: "1200px",
        });

        expect(renderedOptionsCount()).toBe(30);
      });

      it("loads further blocks when the options change while open", async () => {
        const wrapper = await mountOpen({
          options: hundredOptions.slice(0, 10),
          floatingPanelMaxHeight: "1200px",
        });

        await wrapper.setProps({ options: hundredOptions });
        await flushPromises();

        expect(renderedOptionsCount()).toBe(50);
      });

      it("loads further blocks when the available space grows, up to the 382px default", async () => {
        layout.listHeight = 100;
        await mountOpen({ options: hundredOptions, optionsToShow: 5 });
        expect(renderedOptionsCount()).toBe(5);

        layout.listHeight = 1200;
        window.dispatchEvent(new Event("resize"));

        // Blocks of 5 rows of 36px: 360px still fits 382px, 540px scrolls
        await vi.waitFor(() => expect(renderedOptionsCount()).toBe(15));
      });

      it("loads the next block when the scroll is within five real rows of the end", async () => {
        layout.listHeight = 200;
        await mountOpen({ options: hundredOptions });
        const list = optionsList();

        // 25 rows of 36px: 900px of content, 200px visible, 5 rows = 180px of threshold
        Object.defineProperty(list, "scrollTop", {
          configurable: true,
          writable: true,
          value: 550,
        });
        list.dispatchEvent(new Event("scroll"));
        await flushPromises();

        expect(renderedOptionsCount()).toBe(50);
      });

      it("does not load the next block before the scroll is within five real rows of the end", async () => {
        layout.listHeight = 200;
        await mountOpen({ options: hundredOptions });
        const list = optionsList();

        Object.defineProperty(list, "scrollTop", {
          configurable: true,
          writable: true,
          value: 500,
        });
        list.dispatchEvent(new Event("scroll"));
        await flushPromises();

        expect(renderedOptionsCount()).toBe(25);
      });
    });

    describe("keyboard beyond the loaded options", () => {
      const originalScrollIntoView = Element.prototype.scrollIntoView;

      const nextFrame = () => {
        const { promise, resolve } = Promise.withResolvers<number>();
        requestAnimationFrame(resolve);
        return promise;
      };

      const mountOpen = async (props: Record<string, unknown>) => {
        const wrapper = mount(FzSelect, {
          props: { modelValue: "", filterable: false, ...props },
        });
        await wrapper
          .find('button[test-id="fzselect-opener"]')
          .trigger("click");
        await flushPromises();
        // Opening focuses the first option on the next frame: let it land before pressing keys
        await nextFrame();
        return wrapper;
      };

      const option = (value: string) =>
        document.querySelector<HTMLElement>(
          `[role="option"][id$="-option-${value}"]`,
        );

      const focusOption = async (value: string) => {
        option(value)?.focus();
        await flushPromises();
      };

      const pressKey = async (key: string, init: KeyboardEventInit = {}) => {
        document
          .querySelector('[test-id="fzselect-options-container"]')
          ?.dispatchEvent(new KeyboardEvent("keydown", { key, ...init }));
        await flushPromises();
        // The keyboard focus reaches the option on the next frame
        await nextFrame();
      };

      const renderedOptionsCount = () =>
        document.querySelectorAll('button[role="option"]').length;

      const hundredOptions = Array.from({ length: 100 }, (_, i) => ({
        value: `${i}`,
        label: `Option ${i}`,
      }));

      // jsdom implements no scrollIntoView, which follows the focus of every option
      beforeEach(() => {
        Element.prototype.scrollIntoView = vi.fn();
      });

      afterEach(() => {
        Element.prototype.scrollIntoView = originalScrollIntoView;
      });

      it("ArrowDown on the last loaded option loads the next block and focuses the following option", async () => {
        await mountOpen({ options: hundredOptions });
        await focusOption("24");

        await pressKey("ArrowDown");

        expect(document.activeElement).toBe(option("25"));
        expect(renderedOptionsCount()).toBe(50);
      });

      it("ArrowDown on the last loaded option keeps loading past blocks made only of group labels", async () => {
        await mountOpen({
          optionsToShow: 2,
          options: [
            { value: "a", label: "A" },
            { value: "b", label: "B" },
            { kind: "label", label: "Group 1" },
            { kind: "label", label: "Group 2" },
            { value: "c", label: "C" },
          ],
        });
        await focusOption("b");

        await pressKey("ArrowDown");

        expect(document.activeElement).toBe(option("c"));
      });

      it("Tab on the last loaded option loads the next block and focuses the following option", async () => {
        await mountOpen({ options: hundredOptions });
        await focusOption("24");

        await pressKey("Tab");

        expect(document.activeElement).toBe(option("25"));
        expect(renderedOptionsCount()).toBe(50);
      });

      it("End focuses the last option of the whole list", async () => {
        await mountOpen({ options: hundredOptions });

        await pressKey("End");

        expect(document.activeElement).toBe(option("99"));
        expect(renderedOptionsCount()).toBe(100);
      });

      it("ArrowUp on the first option stays there while options remain unrendered", async () => {
        await mountOpen({ options: hundredOptions });

        await pressKey("ArrowUp");

        expect(document.activeElement).toBe(option("0"));
        expect(renderedOptionsCount()).toBe(25);
      });

      it("ArrowUp on the first option wraps to the last option once every option is rendered", async () => {
        await mountOpen({ options: hundredOptions.slice(0, 30) });
        await pressKey("End");
        await pressKey("Home");

        await pressKey("ArrowUp");

        expect(document.activeElement).toBe(option("29"));
      });

      it("Shift+Tab on the first option stays there while options remain unrendered", async () => {
        await mountOpen({ options: hundredOptions });

        await pressKey("Tab", { shiftKey: true });

        expect(document.activeElement).toBe(option("0"));
        expect(renderedOptionsCount()).toBe(25);
      });

      it("ArrowUp from the filter input with no selection focuses the first option while options remain unrendered", async () => {
        const wrapper = await mountOpen({
          filterable: true,
          options: hundredOptions,
        });

        await wrapper.find("input").trigger("keydown", { key: "ArrowUp" });
        await flushPromises();
        await nextFrame();

        expect(document.activeElement).toBe(option("0"));
        expect(renderedOptionsCount()).toBe(25);
      });

      it("ArrowUp from the filter input with no selection focuses the last option once every option is rendered", async () => {
        const wrapper = await mountOpen({
          filterable: true,
          options: hundredOptions.slice(0, 10),
        });

        await wrapper.find("input").trigger("keydown", { key: "ArrowUp" });
        await flushPromises();
        await nextFrame();

        expect(document.activeElement).toBe(option("9"));
      });
    });
  });

  describe("Dropdown Interaction", () => {
    it("toggles dropdown open state when opener is clicked", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.vm.isOpen).toBe(false);

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");

      expect(wrapper.vm.isOpen).toBe(true);
    });

    it("sets aria-expanded attribute correctly", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.attributes("aria-expanded")).toBe("false");

      await button.trigger("click");
      expect(button.attributes("aria-expanded")).toBe("true");
    });

    it("closes dropdown when option is selected", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      expect(wrapper.vm.isOpen).toBe(true);

      await wrapper.vm.$nextTick();
      const optionButton = document.querySelector(
        'button[role="option"]',
      ) as HTMLElement;
      optionButton?.click();

      await wrapper.vm.$nextTick();
      expect(wrapper.vm.isOpen).toBe(false);
    });

    it("emits fzselect:select event when option is selected", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");

      await wrapper.vm.$nextTick();
      const optionButton = document.querySelector(
        'button[role="option"]',
      ) as HTMLElement;
      optionButton?.click();

      await wrapper.vm.$nextTick();
      expect(wrapper.emitted("fzselect:select")).toBeTruthy();
      expect(wrapper.emitted("fzselect:select")?.[0]).toEqual([
        "option1",
        { value: "option1", label: "Option 1" },
      ]);
    });
  });

  describe("Grouped Options", () => {
    it("renders group labels correctly", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { kind: "label", label: "Group 1" },
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();
      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");

      await wrapper.vm.$nextTick();
      const labels = document.querySelectorAll('div[role="group"] > div');
      expect(labels.length).toBe(1);
      expect(labels[0].textContent).toBe("Group 1");
    });
  });

  describe("Container Width Calculation", () => {
    it("calculates container width correctly", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();
      // Access button element via buttonRef exposed from FzSelectButton
      const buttonRef = wrapper.vm.$refs.buttonRef as any;
      const opener = buttonRef?.openerButton as HTMLElement;
      if (!opener) {
        throw new Error("Opener button not found");
      }
      const { maxWidth } = calculateContainerWidth(opener);
      expect(maxWidth).toBeGreaterThan(0);
    });

    it("calculates container width correctly when element is centered", async () => {
      const left = window.innerWidth / 2 - 50;
      const right = window.innerWidth / 2 + 50;
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        () =>
          ({
            width: 100,
            right,
            left,
          }) as DOMRect,
      );

      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();
      // Access button element via buttonRef exposed from FzSelectButton
      const buttonRef = wrapper.vm.$refs.buttonRef as any;
      const opener = buttonRef?.openerButton as HTMLElement;
      if (!opener) {
        throw new Error("Opener button not found");
      }
      const { maxWidth } = calculateContainerWidth(opener);
      expect(maxWidth).toBe(right);
    });
  });

  describe("Accessibility", () => {
    it("sets aria-haspopup attribute", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.attributes("aria-haspopup")).toBe("listbox");
    });

    it("sets aria-labelledby when label is provided", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          label: "Test Label",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.attributes("aria-labelledby")).toBeTruthy();
    });

    describe("with truncateLabel", () => {
      const mountTruncated = () =>
        mount(FzSelect, {
          props: {
            modelValue: "",
            label: "Data di versamento",
            required: true,
            truncateLabel: true,
            options: [{ value: "option1", label: "Option 1" }],
          },
        });

      it("keeps the full label as the opener's accessible name", () => {
        const wrapper = mountTruncated();

        const labelId = wrapper.get('button[test-id="fzselect-opener"]').attributes("aria-labelledby");

        expect(wrapper.get(`[id="${labelId}"]`).text()).toBe("Data di versamento");
      });

      it("keeps the required marker out of the part that is cut", () => {
        const wrapper = mountTruncated();

        const marker = wrapper.findAll("span").filter((span) => span.text() === "*");

        expect(marker).toHaveLength(1);
        expect(marker[0].element.closest(".fz__tooltip")).toBeNull();
      });

      it("keeps the label aside as the opener's description", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            label: "Regime",
            labelAside: "calcolato Ordinario",
            truncateLabel: true,
            options: [{ value: "option1", label: "Option 1" }],
          },
        });

        const asideId = wrapper.get('button[test-id="fzselect-opener"]').attributes("aria-describedby");

        expect(wrapper.get(`[id="${asideId}"]`).text()).toBe("calcolato Ordinario");
      });
    });

    describe("with labelAside", () => {
      const options = [{ value: "option1", label: "Option 1" }];

      it("describes the opener with the label aside", () => {
        const wrapper = mount(FzSelect, {
          props: { modelValue: "", label: "Regime", labelAside: "calcolato Ordinario", options },
        });

        const asideId = wrapper.get('button[test-id="fzselect-opener"]').attributes("aria-describedby");

        expect(wrapper.get(`[id="${asideId}"]`).text()).toBe("calcolato Ordinario");
      });

      it("describes the filter input with the label aside", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            label: "Regime",
            labelAside: "calcolato Ordinario",
            filterable: true,
            options,
          },
        });

        const asideId = wrapper.get("input").attributes("aria-describedby");

        expect(wrapper.get(`[id="${asideId}"]`).text()).toBe("calcolato Ordinario");
      });

      it("keeps the label as the opener's accessible name, without the aside", () => {
        const wrapper = mount(FzSelect, {
          props: { modelValue: "", label: "Regime", labelAside: "calcolato Ordinario", options },
        });

        const labelId = wrapper.get('button[test-id="fzselect-opener"]').attributes("aria-labelledby");

        expect(wrapper.get(`[id="${labelId}"]`).text()).toBe("Regime");
      });

      it("renders no label aside without a label", () => {
        const wrapper = mount(FzSelect, {
          props: { modelValue: "", labelAside: "calcolato Ordinario", options },
        });

        expect(wrapper.text()).not.toContain("calcolato Ordinario");
        expect(wrapper.get('button[test-id="fzselect-opener"]').attributes("aria-describedby")).toBeUndefined();
      });
    });

    it("sets aria-label when label is not provided", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          placeholder: "Select...",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.attributes("aria-label")).toBe("Select...");
    });

    it("sets aria-required when required is true", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          required: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.attributes("aria-required")).toBe("true");
    });

    it("sets aria-invalid when error is true", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          error: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.attributes("aria-invalid")).toBe("true");
    });

    it("sets role='listbox' on options container", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();
      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");

      await wrapper.vm.$nextTick();
      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      );
      expect(container?.getAttribute("role")).toBe("listbox");
    });
  });

  describe("Keyboard Navigation - Opener", () => {
    it("opens dropdown on Enter key", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(wrapper.vm.isOpen).toBe(false);

      await button.trigger("keydown", { key: "Enter" });
      expect(wrapper.vm.isOpen).toBe(true);
    });

    it("opens dropdown on Space key", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(wrapper.vm.isOpen).toBe(false);

      await button.trigger("keydown", { key: " " });
      expect(wrapper.vm.isOpen).toBe(true);
    });

    it("closes dropdown on Escape key when open", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      expect(wrapper.vm.isOpen).toBe(true);

      await button.trigger("keydown", { key: "Escape" });
      expect(wrapper.vm.isOpen).toBe(false);
    });

    it("does not open dropdown on Enter when disabled", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          disabled: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(wrapper.vm.isOpen).toBe(false);

      await button.trigger("keydown", { key: "Enter" });
      expect(wrapper.vm.isOpen).toBe(false);
    });

    it("prevents default behavior on Enter key", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      const event = new KeyboardEvent("keydown", { key: "Enter" });
      const preventDefaultSpy = vi.spyOn(event, "preventDefault");

      await button.element.dispatchEvent(event);
      expect(preventDefaultSpy).toHaveBeenCalled();
    });
  });

  describe("Keyboard Navigation - Options", () => {
    it("navigates to next option on ArrowDown", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      expect(wrapper.vm.focusedIndex).toBe(0);

      container.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown" }),
      );
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(1);
    });

    it("navigates to previous option on ArrowUp", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 2;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(1);
    });

    it("wraps to first option when ArrowDown on last option", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 1;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown" }),
      );
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(0);
    });

    it("wraps to last option when ArrowUp on first option", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(1);
    });

    it("moves to first option on Home key", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 2;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "Home" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(0);
    });

    it("moves to last option on End key", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "End" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(2);
    });

    it("selects focused option on Enter key", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
        attachTo: document.body,
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 1;
      await wrapper.vm.$nextTick();

      // Container is in a Teleport, use document.querySelector
      const containerEl = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      expect(containerEl).toBeTruthy();
      containerEl.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
      await wrapper.vm.$nextTick();

      // Verify selection via emitted event
      expect(wrapper.emitted("update:modelValue")).toBeTruthy();
      expect(wrapper.emitted("update:modelValue")![0]).toEqual(["option2"]);
      expect(wrapper.vm.isOpen).toBe(false);

      wrapper.unmount();
    });

    it("selects focused option on Space key", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
        attachTo: document.body,
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0;
      await wrapper.vm.$nextTick();

      // Container is in a Teleport, use document.querySelector
      const containerEl = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      expect(containerEl).toBeTruthy();
      containerEl.dispatchEvent(
        new KeyboardEvent("keydown", { key: " ", bubbles: true }),
      );
      await wrapper.vm.$nextTick();

      // Verify selection via emitted event
      expect(wrapper.emitted("update:modelValue")).toBeTruthy();
      expect(wrapper.emitted("update:modelValue")![0]).toEqual(["option1"]);
      expect(wrapper.vm.isOpen).toBe(false);

      wrapper.unmount();
    });

    it("closes dropdown on Escape key", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.isOpen).toBe(true);

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.isOpen).toBe(false);
      expect(wrapper.vm.focusedIndex).toBe(-1);
    });

    it("closes dropdown on Escape key when no options are available (empty search results)", async () => {
      vi.useFakeTimers();
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.isOpen).toBe(true);

      // Type a search query that yields no results
      const input = wrapper.find('input[type="text"]');
      await input.setValue("nonexistent");
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter (default delay is 500ms)
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Verify no options are available (selectableOptions is empty)
      expect(wrapper.vm.selectableOptions.length).toBe(0);

      // Press Escape in the input field (delegates to handleOptionsKeydown)
      await input.trigger("keydown", { key: "Escape" });
      await wrapper.vm.$nextTick();

      // Verify dropdown closes even when no options are available
      expect(wrapper.vm.isOpen).toBe(false);
      expect(wrapper.vm.focusedIndex).toBe(-1);

      vi.useRealTimers();
    });

    it("skips labels when navigating with arrows", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { kind: "label", label: "Group 1" },
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { kind: "label", label: "Group 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      // Should start at first selectable option (index 0 in selectableOptions)
      expect(wrapper.vm.focusedIndex).toBe(0);

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown" }),
      );
      await wrapper.vm.$nextTick();
      // Should move to second selectable option, skipping labels
      expect(wrapper.vm.focusedIndex).toBe(1);
    });
  });

  describe("Focus Management - Open/Close", () => {
    it("moves focus to first option when dropdown opens", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
        attachTo: document.body,
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Wait for scrollToFocusedOption

      // Verify focusedIndex is set to first option
      expect(wrapper.vm.focusedIndex).toBe(0);

      // Verify options are rendered (FzAction handles its own focus/tabindex behavior)
      const options = document.querySelectorAll('button[id*="-option-"]');
      expect(options.length).toBeGreaterThan(0);

      wrapper.unmount();
    });

    it("moves focus to selected option when dropdown opens", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option2",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Wait for scrollToFocusedOption

      // Focus should be on selected option (option2)
      expect(wrapper.vm.focusedIndex).toBe(1); // Index of option2 in selectableOptions
    });

    it("returns focus to opener button when dropdown closes", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Wait for focus on option

      // Close dropdown
      wrapper.vm.isOpen = false;
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Wait for focus return

      // Verify focusedIndex is reset
      expect(wrapper.vm.focusedIndex).toBe(-1);
    });

    it("returns focus to opener button after selecting an option", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Wait for focus on option

      // Select first option
      wrapper.vm.handleSelect("option1");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Wait for focus return

      // Verify focusedIndex is reset
      expect(wrapper.vm.focusedIndex).toBe(-1);
    });

    it("returns focus to opener button when closing with Escape", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Wait for focus on option

      // Close with Escape
      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Wait for focus return

      // Verify focusedIndex is reset
      expect(wrapper.vm.focusedIndex).toBe(-1);
    });
  });

  describe("Focus Trap", () => {
    it("wraps to first option when Tab on last option", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 2; // Last option
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.focusedIndex).toBe(0); // Wrapped to first
    });

    it("wraps to last option when Shift+Tab on first option", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0; // First option
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true }),
      );
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.focusedIndex).toBe(2); // Wrapped to last
    });

    it("moves to next option when Tab on non-last option", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0; // First option
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.focusedIndex).toBe(1); // Moved to next
    });

    it("moves to previous option when Shift+Tab on non-first option", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 2; // Last option
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      container.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true }),
      );
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.focusedIndex).toBe(1); // Moved to previous
    });

    it("prevents default Tab behavior to trap focus", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      const event = new KeyboardEvent("keydown", { key: "Tab" });
      const preventDefaultSpy = vi.spyOn(event, "preventDefault");

      container.dispatchEvent(event);
      expect(preventDefaultSpy).toHaveBeenCalled();
    });
  });

  describe("Screen Reader Accessibility", () => {
    it("sets aria-activedescendant when option is focused", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      expect(container.getAttribute("aria-activedescendant")).toBeTruthy();
      expect(container.getAttribute("aria-activedescendant")).toContain(
        "option1",
      );
    });

    it("updates aria-activedescendant when navigating options", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      const firstId = container.getAttribute("aria-activedescendant");

      wrapper.vm.focusedIndex = 1;
      await wrapper.vm.$nextTick();

      const secondId = container.getAttribute("aria-activedescendant");
      expect(secondId).not.toBe(firstId);
      expect(secondId).toContain("option2");
    });

    it("removes aria-activedescendant when dropdown closes", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      expect(container.getAttribute("aria-activedescendant")).toBeTruthy();

      wrapper.vm.isOpen = false;
      await wrapper.vm.$nextTick();

      expect(container.getAttribute("aria-activedescendant")).toBeNull();
    });

    it("assigns unique IDs to option elements", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      const optionButtons = document.querySelectorAll('button[role="option"]');
      expect(optionButtons.length).toBeGreaterThan(0);

      const ids = Array.from(optionButtons).map((btn) => btn.id);
      expect(ids.every((id) => id && id.length > 0)).toBe(true);
      expect(new Set(ids).size).toBe(ids.length); // All IDs are unique
    });
  });

  describe("Keyboard Navigation - Readonly/Disabled States", () => {
    it("does not open dropdown with Enter key when readonly", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          readonly: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("keydown.enter");
      expect(wrapper.vm.isOpen).toBe(false);
    });

    it("does not open dropdown with Space key when readonly", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          readonly: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("keydown.space");
      expect(wrapper.vm.isOpen).toBe(false);
    });

    it("does not navigate options when readonly", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          readonly: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      // Readonly should prevent opening dropdown
      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();

      // Dropdown should not open when readonly
      expect(wrapper.vm.isOpen).toBe(false);
    });

    it("does not open dropdown with Enter key when disabled", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          disabled: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("keydown.enter");
      expect(wrapper.vm.isOpen).toBe(false);
    });

    it("does not navigate options when disabled", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          disabled: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      // Disabled should prevent opening dropdown
      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();

      // Dropdown should not open when disabled
      expect(wrapper.vm.isOpen).toBe(false);
    });
  });

  describe("Keyboard Navigation - Edge Cases", () => {
    it("handles keyboard navigation with single option", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [{ value: "option1", label: "Option 1" }],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      expect(wrapper.vm.focusedIndex).toBe(0);

      // ArrowDown should wrap to first (and only) option
      container.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown" }),
      );
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(0);

      // ArrowUp should wrap to first (and only) option
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(0);
    });
  });

  describe("Keyboard Navigation - Integration Tests", () => {
    it("completes full flow: open → navigate → select → close", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
        attachTo: document.body,
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');

      // 1. Open with Enter
      await openerButton.trigger("keydown", { key: "Enter" });
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.isOpen).toBe(true);
      expect(wrapper.vm.focusedIndex).toBe(0);

      // 2. Navigate to second option with ArrowDown
      // Container is in a Teleport, use document.querySelector
      const containerEl = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;
      expect(containerEl).toBeTruthy();
      containerEl.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
      );
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(1);

      // 3. Select with Enter
      containerEl.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
      await wrapper.vm.$nextTick();

      // Verify selection via emitted event
      expect(wrapper.emitted("update:modelValue")).toBeTruthy();
      expect(wrapper.emitted("update:modelValue")![0]).toEqual(["option2"]);
      expect(wrapper.vm.isOpen).toBe(false);

      // 4. Verify focusedIndex reset
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(-1);

      wrapper.unmount();
    });

    it("handles Tab navigation flow correctly", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 0;
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;

      // Tab to next
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(1);

      // Tab again should wrap to first
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(0);
    });
  });

  describe("Focus Management - Edge Cases", () => {
    it("handles focus return when dropdown closes via click outside", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.isOpen).toBe(true);

      // Simulate click outside (closes dropdown)
      wrapper.vm.isOpen = false;
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      // Verify focusedIndex is reset
      expect(wrapper.vm.focusedIndex).toBe(-1);
    });

    it("handles focus initialization when opening with selected value", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option2",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
            { value: "option3", label: "Option 3" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      // Should focus on selected option (option2, index 1)
      expect(wrapper.vm.focusedIndex).toBe(1);
    });

    it("handles focus when readonly prop changes", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          readonly: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.isOpen).toBe(true);

      // Change to readonly
      await wrapper.setProps({ readonly: true });
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Additional nextTick for focus management

      // Dropdown should close and focusedIndex reset
      expect(wrapper.vm.isOpen).toBe(false);
      expect(wrapper.vm.focusedIndex).toBe(-1);
    });

    it("handles focus when disabled prop changes", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          disabled: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const openerButton = wrapper.find('button[test-id="fzselect-opener"]');
      await openerButton.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.isOpen).toBe(true);

      // Change to disabled
      await wrapper.setProps({ disabled: true });
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick(); // Additional nextTick for focus management

      // Dropdown should close and focusedIndex reset
      expect(wrapper.vm.isOpen).toBe(false);
      expect(wrapper.vm.focusedIndex).toBe(-1);
    });

    it("maintains focus trap when options change dynamically", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();

      wrapper.vm.focusedIndex = 1; // Last option
      await wrapper.vm.$nextTick();

      // Add more options dynamically
      await wrapper.setProps({
        options: [
          { value: "option1", label: "Option 1" },
          { value: "option2", label: "Option 2" },
          { value: "option3", label: "Option 3" },
          { value: "option4", label: "Option 4" },
        ],
      });
      await wrapper.vm.$nextTick();

      const container = document.querySelector(
        '[test-id="fzselect-options-container"]',
      ) as HTMLElement;

      // Tab should still work and wrap correctly
      container.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBeGreaterThanOrEqual(0);
      expect(wrapper.vm.focusedIndex).toBeLessThan(4);
    });
  });

  describe("Exposed Methods", () => {
    it("exposes handlePickerClick method", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.vm.handlePickerClick).toBeDefined();
      expect(typeof wrapper.vm.handlePickerClick).toBe("function");
    });

    it("exposes forceOpen method", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.vm.forceOpen).toBeDefined();
      expect(typeof wrapper.vm.forceOpen).toBe("function");
    });

    it("forceOpen method opens the dropdown", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      expect(wrapper.vm.isOpen).toBe(false);
      await wrapper.vm.forceOpen();
      expect(wrapper.vm.isOpen).toBe(true);
    });
  });

  describe("Fuzzy Search", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("uses fuzzy search by default (fuzzySearch: true)", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          options: [
            { value: "1", label: "JavaScript" },
            { value: "2", label: "TypeScript" },
            { value: "3", label: "Python" },
            { value: "4", label: "Java" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.setValue("javasc");
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Fuzzy search should find "JavaScript" (and possibly "Java" if it matches)
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBeGreaterThan(0);
      const optionTexts = Array.from(options).map((opt) => opt.textContent);
      expect(optionTexts.some((text) => text?.includes("JavaScript"))).toBe(
        true,
      );
    });

    it("uses simple includes search when fuzzySearch is false", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          fuzzySearch: false,
          options: [
            { value: "1", label: "JavaScript" },
            { value: "2", label: "TypeScript" },
            { value: "3", label: "Python" },
            { value: "4", label: "Java" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.setValue("java");
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Simple includes search should find both "JavaScript" and "Java"
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBe(2);
      const optionTexts = Array.from(options).map((opt) => opt.textContent);
      expect(optionTexts.some((text) => text?.includes("JavaScript"))).toBe(
        true,
      );
      expect(optionTexts.some((text) => text?.includes("Java"))).toBe(true);
    });

    it("fuzzy search handles typos and partial matches", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          fuzzySearch: true,
          options: [
            { value: "1", label: "JavaScript" },
            { value: "2", label: "TypeScript" },
            { value: "3", label: "Python" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.setValue("javascrpt"); // Typo: missing 'i'
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Fuzzy search should still find "JavaScript" despite typo
      // (may also find TypeScript if it matches)
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBeGreaterThan(0);
      const optionTexts = Array.from(options).map((opt) => opt.textContent);
      expect(optionTexts.some((text) => text?.includes("JavaScript"))).toBe(
        true,
      );
    });

    it("simple search does not handle typos (exact substring match only)", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          fuzzySearch: false,
          options: [
            { value: "1", label: "JavaScript" },
            { value: "2", label: "TypeScript" },
            { value: "3", label: "Python" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.setValue("javascrpt"); // Typo: missing 'i'
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Simple search should not find anything with typo
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBe(0);
    });

    it("fuzzy search is case-insensitive", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          fuzzySearch: true,
          options: [
            { value: "1", label: "JavaScript" },
            { value: "2", label: "TypeScript" },
            { value: "3", label: "Python" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.setValue("JAVASCRIPT");
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Fuzzy search should find "JavaScript" regardless of case
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBeGreaterThan(0);
      const optionTexts = Array.from(options).map((opt) => opt.textContent);
      expect(optionTexts.some((text) => text?.includes("JavaScript"))).toBe(
        true,
      );
    });

    it("simple search is case-insensitive", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          fuzzySearch: false,
          options: [
            { value: "1", label: "JavaScript" },
            { value: "2", label: "TypeScript" },
            { value: "3", label: "Python" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.setValue("JAVASCRIPT");
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Simple search should find "JavaScript" regardless of case
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBe(1);
      expect(options[0]?.textContent).toContain("JavaScript");
    });

    it("fuzzy search works with grouped options", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          fuzzySearch: true,
          options: [
            { kind: "label", label: "Frontend" },
            { value: "1", label: "JavaScript" },
            { value: "2", label: "TypeScript" },
            { kind: "label", label: "Backend" },
            { value: "3", label: "Python" },
            { value: "4", label: "Java" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.setValue("javasc");
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Should find JavaScript (and possibly Java) and preserve group structure
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBeGreaterThan(0);
      const optionTexts = Array.from(options).map((opt) => opt.textContent);
      expect(optionTexts.some((text) => text?.includes("JavaScript"))).toBe(
        true,
      );
    });

    it("simple search works with grouped options", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          fuzzySearch: false,
          options: [
            { kind: "label", label: "Frontend" },
            { value: "1", label: "JavaScript" },
            { value: "2", label: "TypeScript" },
            { kind: "label", label: "Backend" },
            { value: "3", label: "Python" },
            { value: "4", label: "Java" },
          ],
        },
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.setValue("java");
      await wrapper.vm.$nextTick();

      // Advance timers to trigger debounced filter
      vi.advanceTimersByTime(500);
      await wrapper.vm.$nextTick();

      // Should find both JavaScript and Java
      const options = document.querySelectorAll('button[role="option"]');
      expect(options.length).toBe(2);
      const optionTexts = Array.from(options).map((opt) => opt.textContent);
      expect(optionTexts.some((text) => text?.includes("JavaScript"))).toBe(
        true,
      );
      expect(optionTexts.some((text) => text?.includes("Java"))).toBe(true);
    });
  });

  describe("Clear icon", () => {
    it("shows clear icon when clearable is true and value is selected", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option1",
          clearable: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();

      // Find clear icon button (xmark icon)
      const clearButton = wrapper.find('button[aria-label="Clear selection"]');
      expect(clearButton.exists()).toBe(true);
    });

    it("does not show clear icon when clearable is false", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option1",
          clearable: false,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();

      const clearButton = wrapper.find('button[aria-label="Clear selection"]');
      expect(clearButton.exists()).toBe(false);
    });

    it("does not show clear icon when no value is selected", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: undefined,
          clearable: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();

      const clearButton = wrapper.find('button[aria-label="Clear selection"]');
      expect(clearButton.exists()).toBe(false);
    });

    it("does not show clear icon when disabled", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option1",
          clearable: true,
          disabled: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();

      const clearButton = wrapper.find('button[aria-label="Clear selection"]');
      expect(clearButton.exists()).toBe(false);
    });

    it("does not show clear icon when readonly", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option1",
          clearable: true,
          readonly: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();

      const clearButton = wrapper.find('button[aria-label="Clear selection"]');
      expect(clearButton.exists()).toBe(false);
    });

    it("clears selection when clear icon is clicked", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option1",
          clearable: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();

      const clearButton = wrapper.find('button[aria-label="Clear selection"]');
      expect(clearButton.exists()).toBe(true);

      await clearButton.trigger("click");
      await wrapper.vm.$nextTick();

      expect(wrapper.emitted("fzselect:select")).toBeTruthy();
      expect(wrapper.emitted("fzselect:select")?.[0]).toEqual([
        undefined,
        undefined,
      ]);
      expect(wrapper.emitted("update:modelValue")).toBeTruthy();
      expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([undefined]);
    });

    it("shows clear icon in filterable mode when value is selected", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option1",
          clearable: true,
          filterable: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();

      // Open dropdown to show input
      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      // Clear icon should be visible in input's right-icon slot
      const clearButton = wrapper.find('button[aria-label="Clear selection"]');
      expect(clearButton.exists()).toBe(true);
    });

    it("clears selection when clear icon is clicked in filterable mode", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "option1",
          clearable: true,
          filterable: true,
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.vm.$nextTick();

      // Open dropdown to show input
      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const clearButton = wrapper.find('button[aria-label="Clear selection"]');
      expect(clearButton.exists()).toBe(true);

      await clearButton.trigger("click");
      await wrapper.vm.$nextTick();

      expect(wrapper.emitted("fzselect:select")).toBeTruthy();
      expect(wrapper.emitted("fzselect:select")?.[0]).toEqual([
        undefined,
        undefined,
      ]);
      expect(wrapper.emitted("update:modelValue")).toBeTruthy();
      expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([undefined]);
    });
  });

  describe("Slot forwarding", () => {
    it("should not render empty help span when help slot is not provided", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [{ value: "option1", label: "Option 1" }],
        },
      });

      await wrapper.vm.$nextTick();

      const helpSpan = wrapper.findComponent({ name: "FzSelectHelpError" });
      const span = helpSpan.find("span");
      expect(span.exists()).toBe(false);
    });

    it("should render help text when help slot is provided", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [{ value: "option1", label: "Option 1" }],
        },
        slots: {
          help: "Help message",
        },
      });

      await wrapper.vm.$nextTick();

      const helpSpan = wrapper.findComponent({ name: "FzSelectHelpError" });
      const span = helpSpan.find("span");
      expect(span.exists()).toBe(true);
      expect(span.text()).toContain("Help message");
    });

    it("should not render empty error alert when error is true but error slot is not provided", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          error: true,
          options: [{ value: "option1", label: "Option 1" }],
        },
      });

      await wrapper.vm.$nextTick();

      const helpError = wrapper.findComponent({ name: "FzSelectHelpError" });
      const alert = helpError.findComponent({ name: "FzAlert" });
      expect(alert.exists()).toBe(false);
    });

    it("should render error message when error is true and error slot is provided", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          error: true,
          options: [{ value: "option1", label: "Option 1" }],
        },
        slots: {
          error: "Error message",
        },
      });

      await wrapper.vm.$nextTick();

      const helpError = wrapper.findComponent({ name: "FzSelectHelpError" });
      const alert = helpError.findComponent({ name: "FzAlert" });
      expect(alert.exists()).toBe(true);
      expect(alert.text()).toContain("Error message");
    });
  });

  describe("Visual emphasis states", () => {
    const defaultOptions = [
      { value: "option1", label: "Option 1" },
      { value: "option2", label: "Option 2" },
    ];

    describe("Highlighted state", () => {
      it("applies highlighted button classes when highlighted is true", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-semantic-warning-50");
        expect(button.classes()).toContain("border-semantic-warning-200");
        expect(button.classes()).toContain("ring-2");
        expect(button.classes()).toContain("ring-semantic-warning-100");
      });

      it("works with backoffice environment", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            environment: "backoffice",
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("h-32");
        expect(button.classes()).toContain("bg-semantic-warning-50");
      });

      it("works with filterable mode (button shows emphasis when closed)", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            filterable: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-semantic-warning-50");
        expect(button.classes()).toContain("border-semantic-warning-200");
      });
    });

    describe("AI Reasoning state", () => {
      it("applies aiReasoning button classes when aiReasoning is true", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-purple-50");
        expect(button.classes()).toContain("border-purple-600");
        expect(button.classes()).toContain("ring-2");
        expect(button.classes()).toContain("ring-purple-200");
      });

      it("auto-renders sparkles icon with aria-hidden", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        await wrapper.vm.$nextTick();

        const icons = wrapper.findAllComponents({ name: "FzIcon" });
        const sparklesIcon = icons.find(
          (icon: any) => icon.props("name") === "sparkles",
        );
        expect(sparklesIcon?.exists()).toBe(true);
        expect(sparklesIcon?.props("variant")).toBe("fas");

        const rootElement = sparklesIcon?.element as HTMLElement;
        expect(rootElement.getAttribute("aria-hidden")).toBe("true");
      });

      it("does not render sparkles when leftIcon is provided", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            leftIcon: "bell",
            options: defaultOptions,
          },
        });

        await wrapper.vm.$nextTick();

        const icons = wrapper.findAllComponents({ name: "FzIcon" });
        const sparklesIcon = icons.find(
          (icon: any) => icon.props("name") === "sparkles",
        );
        expect(sparklesIcon).toBeUndefined();

        const bellIcon = icons.find(
          (icon: any) => icon.props("name") === "bell",
        );
        expect(bellIcon?.exists()).toBe(true);
      });

      it("sparkles icon is purple-600 by default", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        await wrapper.vm.$nextTick();

        const icons = wrapper.findAllComponents({ name: "FzIcon" });
        const sparklesIcon = icons.find(
          (icon: any) => icon.props("name") === "sparkles",
        );
        expect(sparklesIcon?.classes()).toContain("text-purple-600");
      });

      it("sparkles icon is grey-300 when disabled", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            disabled: true,
            options: defaultOptions,
          },
        });

        await wrapper.vm.$nextTick();

        const icons = wrapper.findAllComponents({ name: "FzIcon" });
        const sparklesIcon = icons.find(
          (icon: any) => icon.props("name") === "sparkles",
        );
        expect(sparklesIcon?.classes()).toContain("text-grey-300");
      });

      it("sparkles icon is grey-300 when error", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            error: true,
            options: defaultOptions,
          },
        });

        await wrapper.vm.$nextTick();

        const icons = wrapper.findAllComponents({ name: "FzIcon" });
        const sparklesIcon = icons.find(
          (icon: any) => icon.props("name") === "sparkles",
        );
        expect(sparklesIcon?.classes()).toContain("text-grey-300");
      });
    });

    describe("Priority overrides", () => {
      it("error overrides highlighted", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            error: true,
            highlighted: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("border-semantic-error-200");
        expect(button.classes()).not.toContain("bg-semantic-warning-50");
      });

      it("error overrides aiReasoning", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            error: true,
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("border-semantic-error-200");
        expect(button.classes()).not.toContain("bg-purple-50");
      });

      it("disabled overrides highlighted", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            disabled: true,
            highlighted: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-grey-100");
        expect(button.classes()).not.toContain("bg-semantic-warning-50");
      });

      it("disabled overrides aiReasoning", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            disabled: true,
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-grey-100");
        expect(button.classes()).not.toContain("bg-purple-50");
      });

      it("readonly overrides highlighted", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            readonly: true,
            highlighted: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-grey-100");
        expect(button.classes()).not.toContain("bg-semantic-warning-50");
      });

      it("highlighted takes priority over aiReasoning", () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-semantic-warning-50");
        expect(button.classes()).not.toContain("bg-purple-50");
      });
    });

    describe("Reset on user selection", () => {
      it("highlighted reverts to default on click selection", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-semantic-warning-50");

        await button.trigger("click");
        await wrapper.vm.$nextTick();

        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        expect(button.classes()).not.toContain("bg-semantic-warning-50");
        expect(button.classes()).toContain("border-grey-200");
      });

      it("aiReasoning reverts to default on click selection", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-purple-50");

        await button.trigger("click");
        await wrapper.vm.$nextTick();

        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        expect(button.classes()).not.toContain("bg-purple-50");
        expect(button.classes()).toContain("border-grey-200");
      });

      it("emits update:highlighted false on selection", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        await button.trigger("click");
        await wrapper.vm.$nextTick();

        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        expect(wrapper.emitted("update:highlighted")).toBeTruthy();
        expect(wrapper.emitted("update:highlighted")?.[0]).toEqual([false]);
      });

      it("emits update:aiReasoning false on selection", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        await button.trigger("click");
        await wrapper.vm.$nextTick();

        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        expect(wrapper.emitted("update:aiReasoning")).toBeTruthy();
        expect(wrapper.emitted("update:aiReasoning")?.[0]).toEqual([false]);
      });

      it("emits both update events when both are active", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        await button.trigger("click");
        await wrapper.vm.$nextTick();

        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        expect(wrapper.emitted("update:highlighted")?.[0]).toEqual([false]);
        expect(wrapper.emitted("update:aiReasoning")?.[0]).toEqual([false]);
      });

      it("does not emit update events when no emphasis is active", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        await button.trigger("click");
        await wrapper.vm.$nextTick();

        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        expect(wrapper.emitted("update:highlighted")).toBeFalsy();
        expect(wrapper.emitted("update:aiReasoning")).toBeFalsy();
      });

      it("keyboard selection (Enter) triggers same reset", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            filterable: false,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-semantic-warning-50");

        // Open dropdown
        await button.trigger("click");
        await wrapper.vm.$nextTick();

        // Navigate and select via options container keyboard events
        const container = document.querySelector(
          '[test-id="fzselect-options-container"]',
        ) as HTMLElement;

        container.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
        await wrapper.vm.$nextTick();

        expect(wrapper.emitted("update:highlighted")).toBeTruthy();
        expect(wrapper.emitted("update:highlighted")?.[0]).toEqual([false]);
      });
    });

    describe("Reset on clear", () => {
      it("highlighted reverts on clear click", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "option1",
            highlighted: true,
            clearable: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-semantic-warning-50");

        const clearButton = wrapper.find(
          'button[aria-label="Clear selection"]',
        );
        await clearButton.trigger("click");
        await wrapper.vm.$nextTick();

        expect(button.classes()).not.toContain("bg-semantic-warning-50");
      });

      it("emits update:highlighted false on clear", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "option1",
            highlighted: true,
            clearable: true,
            options: defaultOptions,
          },
        });

        const clearButton = wrapper.find(
          'button[aria-label="Clear selection"]',
        );
        await clearButton.trigger("click");
        await wrapper.vm.$nextTick();

        expect(wrapper.emitted("update:highlighted")).toBeTruthy();
        expect(wrapper.emitted("update:highlighted")?.[0]).toEqual([false]);
      });
    });

    describe("Re-enabling emphasis", () => {
      it("re-applies highlighted when prop cycles false -> true after selection", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-semantic-warning-50");

        // Select an option to reset emphasis
        await button.trigger("click");
        await wrapper.vm.$nextTick();
        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        expect(button.classes()).not.toContain("bg-semantic-warning-50");

        // Re-enable highlighted
        await wrapper.setProps({ highlighted: false });
        await wrapper.setProps({ highlighted: true });
        await wrapper.vm.$nextTick();

        expect(button.classes()).toContain("bg-semantic-warning-50");
      });

      it("re-applies aiReasoning and sparkles via prop cycle", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            aiReasoning: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-purple-50");

        // Select an option to reset emphasis
        await button.trigger("click");
        await wrapper.vm.$nextTick();
        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        expect(button.classes()).not.toContain("bg-purple-50");

        // Re-enable aiReasoning
        await wrapper.setProps({ aiReasoning: false });
        await wrapper.setProps({ aiReasoning: true });
        await wrapper.vm.$nextTick();

        expect(button.classes()).toContain("bg-purple-50");

        const icons = wrapper.findAllComponents({ name: "FzIcon" });
        const sparklesIcon = icons.find(
          (icon: any) => icon.props("name") === "sparkles",
        );
        expect(sparklesIcon?.exists()).toBe(true);
      });
    });

    describe("Filterable mode emphasis persistence", () => {
      it("emphasis styling persists when user types in filter input", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            filterable: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');
        expect(button.classes()).toContain("bg-semantic-warning-50");

        // Open dropdown (shows FzInput)
        await button.trigger("click");
        await wrapper.vm.$nextTick();

        // Find the inner FzInput and type in it
        const input = wrapper.find("input");
        if (input.exists()) {
          await input.setValue("Option");
          await wrapper.vm.$nextTick();
        }

        // Close without selecting
        await button.trigger("keydown", { key: "Escape" });
        await wrapper.vm.$nextTick();

        // Emphasis should still be on the button
        expect(button.classes()).toContain("bg-semantic-warning-50");
        expect(wrapper.emitted("update:highlighted")).toBeFalsy();
      });

      it("emphasis resets only on option selection in filterable mode", async () => {
        const wrapper = mount(FzSelect, {
          props: {
            modelValue: "",
            highlighted: true,
            filterable: true,
            options: defaultOptions,
          },
        });

        const button = wrapper.find('button[test-id="fzselect-opener"]');

        // Open dropdown
        await button.trigger("click");
        await wrapper.vm.$nextTick();

        // Select an option
        const optionButton = document.querySelector(
          'button[role="option"]',
        ) as HTMLElement;
        optionButton?.click();
        await wrapper.vm.$nextTick();

        // Emphasis should be reset
        expect(button.classes()).not.toContain("bg-semantic-warning-50");
        expect(wrapper.emitted("update:highlighted")?.[0]).toEqual([false]);
      });
    });
  });

  describe("HD-23713: Space in filterable mode", () => {
    it("does not preventDefault Space when filterable input is focused with no option focused", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          options: [
            { value: "1", label: "foo bar" },
            { value: "2", label: "foo baz" },
          ],
        },
        attachTo: document.body,
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      // In filterable mode, focusedIndex is -1 when input is focused
      expect(wrapper.vm.focusedIndex).toBe(-1);

      const input = wrapper.find('input[type="text"]')
        .element as HTMLInputElement;
      const spaceEvent = new KeyboardEvent("keydown", {
        key: " ",
        bubbles: true,
        cancelable: true,
      });
      input.dispatchEvent(spaceEvent);
      await wrapper.vm.$nextTick();

      // The fix: preventDefault must NOT be called when focusedIndex < 0,
      // so the browser is free to insert the space into the input.
      expect(spaceEvent.defaultPrevented).toBe(false);
      // Dropdown remains open, no selection emitted
      expect(wrapper.vm.isOpen).toBe(true);
      expect(wrapper.emitted("update:modelValue")).toBeFalsy();

      wrapper.unmount();
    });

    it("still selects focused option on Space in filterable mode after ArrowDown", async () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          filterable: true,
          options: [
            { value: "1", label: "foo bar" },
            { value: "2", label: "foo baz" },
          ],
        },
        attachTo: document.body,
      });

      const button = wrapper.find('button[test-id="fzselect-opener"]');
      await button.trigger("click");
      await wrapper.vm.$nextTick();

      const input = wrapper.find('input[type="text"]');
      await input.trigger("keydown", { key: "ArrowDown" });
      await wrapper.vm.$nextTick();
      expect(wrapper.vm.focusedIndex).toBe(0);

      const spaceEvent = new KeyboardEvent("keydown", {
        key: " ",
        bubbles: true,
        cancelable: true,
      });
      (input.element as HTMLInputElement).dispatchEvent(spaceEvent);
      await wrapper.vm.$nextTick();

      // With an option focused, preventDefault fires and selection happens
      expect(spaceEvent.defaultPrevented).toBe(true);
      expect(wrapper.emitted("update:modelValue")).toBeTruthy();
      expect(wrapper.emitted("update:modelValue")![0]).toEqual(["1"]);

      wrapper.unmount();
    });
  });

  describe("DS-GAP baselines", () => {
    it("applies text-core-black on the floating container", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "1", label: "Option 1" },
            { value: "2", label: "Option 2" },
          ],
        },
      });
      expect(wrapper.html()).toContain("text-core-black");
      wrapper.unmount();
    });

    it("applies font-normal text-base mb-0 on the label, identical in both environments", () => {
      const fo = mount(FzSelect, {
        props: {
          modelValue: "",
          label: "My label",
          environment: "frontoffice",
          options: [
            { value: "1", label: "Option 1" },
            { value: "2", label: "Option 2" },
          ],
        },
      });
      const foLabel = fo.find("label");
      expect(foLabel.exists()).toBe(true);
      expect(foLabel.classes()).toEqual(
        expect.arrayContaining([
          "font-normal",
          "text-base",
          "mb-0",
          "text-grey-500",
        ]),
      );
      fo.unmount();

      const bo = mount(FzSelect, {
        props: {
          modelValue: "",
          label: "My label",
          environment: "backoffice",
          options: [
            { value: "1", label: "Option 1" },
            { value: "2", label: "Option 2" },
          ],
        },
      });
      const boLabel = bo.find("label");
      expect(boLabel.classes()).toEqual(foLabel.classes());
      bo.unmount();
    });

    it("pairs border-1 with border-solid on the opener", () => {
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "1", label: "Option 1" },
            { value: "2", label: "Option 2" },
          ],
        },
      });
      const button = wrapper.find('button[test-id="fzselect-opener"]');
      expect(button.classes()).toContain("border-1");
      expect(button.classes()).toContain("border-solid");
      wrapper.unmount();
    });
  });

  describe("Vue warnings", () => {
    it("opens text-only options without any component warning", async () => {
      const warnings: string[] = [];
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
        global: {
          config: { warnHandler: (message) => warnings.push(message) },
        },
      });

      await wrapper.find('button[test-id="fzselect-opener"]').trigger("click");

      expect(document.querySelectorAll('button[role="option"]')).toHaveLength(2);
      expect(warnings).toEqual([]);
      wrapper.unmount();
    });

    it("opens text-only options without the toRefs() reactivity warning", async () => {
      const warn = vi.spyOn(console, "warn");
      const wrapper = mount(FzSelect, {
        props: {
          modelValue: "",
          options: [
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ],
        },
      });

      await wrapper.find('button[test-id="fzselect-opener"]').trigger("click");

      expect(warn.mock.calls.flat()).not.toContainEqual(
        expect.stringContaining("toRefs() expects a reactive object"),
      );
      wrapper.unmount();
    });
  });
});
