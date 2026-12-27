/* The homepage prompt. Projects are read from the page itself (every element
   with data-project), so adding a card or row is enough to list it here.
   Output is always built from text nodes, never from HTML strings. */

(function () {
  "use strict";

  var HOME = "~";
  var PROJECTS = "~/projects";

  function init() {
    var out = document.getElementById("term-out");
    var form = document.getElementById("term-form");
    var input = document.getElementById("term-input");
    var cwdLabel = document.getElementById("term-cwd");
    var chips = document.getElementById("term-chips");
    if (!out || !form || !input || !cwdLabel || !chips) return;

    var cwd = HOME;
    var typed = [];
    var cursor = 0;

    /* Files and folders -------------------------------------------------- */

    var projects = {};
    var dirs = {};
    var links = {
      "~/archive": "/archive/",
      "~/blog": "/blog/",
      "~/projects/.hidden": "/lab/"
    };
    dirs[HOME] = ["about.txt", "background.txt", "contact.txt", "projects/", "archive/", "blog/"];
    dirs[PROJECTS] = [];

    document.querySelectorAll("[data-project]").forEach(function (el) {
      var name = el.dataset.project;
      var dir = PROJECTS + "/" + el.dataset.dir;
      if (!dirs[dir]) {
        dirs[dir] = [];
        dirs[PROJECTS].push(el.dataset.dir + "/");
      }
      dirs[dir].push(name);
      projects[name] = {
        href: el.querySelector(".links a").getAttribute("href"),
        meta: [tidy(el.querySelector(".year")), tidy(el.querySelector(".meta"))].filter(Boolean).join(" · "),
        text: tidy(el.querySelector(".pane-body p, .row-text p"))
      };
    });
    dirs[PROJECTS].push(".hidden/");

    var files = {
      "about.txt": function () { return [tidy(document.querySelector(".hero .intro"))]; },
      "background.txt": function () {
        return Array.from(document.querySelectorAll("#about p:not(.cmd)"), tidy);
      }
    };

    function tidy(el) {
      return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
    }

    function has(map, key) {
      return Object.prototype.hasOwnProperty.call(map, key);
    }

    /* Turns what was typed into an absolute path such as ~/projects/rpg. */
    function absolute(arg, base) {
      var path = arg.charAt(0) === "~" || arg.charAt(0) === "/" ? [] : base.split("/").slice(1);
      arg.replace(/^~/, "").split("/").forEach(function (part) {
        if (part === "..") path.pop();
        else if (part && part !== ".") path.push(part);
      });
      return [HOME].concat(path).join("/");
    }

    /* Relative to here first, then to ~/projects, so "ls rpg" works anywhere. */
    function find(arg) {
      var paths = [absolute(arg, cwd), absolute(arg, PROJECTS), absolute(arg, HOME)];
      for (var i = 0; i < paths.length; i++) {
        var path = paths[i];
        var name = path.split("/").pop();
        var parent = path.slice(0, -name.length - 1);
        if (has(dirs, path)) return { type: "dir", path: path };
        if (has(links, path)) return { type: "link", name: name, href: links[path] };
        if (parent === HOME && dirs[HOME].indexOf(name) !== -1) return { type: "file", name: name };
        if (has(dirs, parent) && has(projects, name) && dirs[parent].indexOf(name) !== -1) {
          return { type: "project", name: name, href: projects[name].href };
        }
      }
      var bare = arg.replace(/\/$/, "");
      if (has(projects, bare)) return { type: "project", name: bare, href: projects[bare].href };
      if (bare === "lab") return { type: "link", name: "lab", href: "/lab/" };
      return null;
    }

    /* Output ------------------------------------------------------------- */

    function make(tag, cls, text) {
      var el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      return el;
    }

    function print(text, cls) {
      return out.appendChild(make("p", cls, text));
    }

    function link(text, href) {
      var a = make("a", "", text);
      a.href = href;
      return a;
    }

    function runButton(text, line) {
      var b = make("button", "", text);
      b.type = "button";
      b.dataset.run = line;
      return b;
    }

    function table(rows, cls) {
      var dl = out.appendChild(make("dl", cls));
      rows.forEach(function (row) {
        dl.appendChild(make("dt")).append(row[0]);
        dl.appendChild(make("dd")).append(row[1]);
      });
    }

    function go(name, href) {
      var p = print("opening ", "dim");
      var a = p.appendChild(link(name, href));
      a.click();
    }

    /* Commands ----------------------------------------------------------- */

    var commands = {
      help: function () {
        table([
          [runButton("ls", "ls"), "list files, or ls <folder>"],
          ["cd", "change folder"],
          ["cat", "read a file or a project summary"],
          ["open", "open a project"],
          [runButton("theme", "theme"), "switch light and dark"],
          [runButton("contact", "contact"), "ways to reach me"],
          [runButton("clear", "clear"), "clear the screen"]
        ]);
        print("tab completes, arrow up repeats, and ls -a projects shows a little more", "dim");
      },

      ls: function (args) {
        var all = args.some(function (a) { return /^-\w*a/.test(a); });
        var arg = args.filter(function (a) { return a.charAt(0) !== "-"; })[0];
        var node = arg ? find(arg) : { type: "dir", path: cwd };
        if (!node) return print("ls: " + arg + ": no such file or folder", "err");
        if (node.type === "link") return go(node.name, node.href);
        if (node.type !== "dir") return print(node.name);
        var names = dirs[node.path].filter(function (n) { return all || n.charAt(0) !== "."; });
        if (has(projects, names[0])) {
          return table(names.map(function (n) {
            return [link(n, projects[n].href), projects[n].meta];
          }), "projects");
        }
        var p = print("");
        names.forEach(function (n, i) {
          if (i) p.append("  ");
          var path = node.path + "/" + n.replace(/\/$/, "");
          if (has(links, path)) p.append(link(n, links[path]));
          else p.append(runButton(n, (has(dirs, path) ? "ls " : "cat ") + path));
        });
      },

      cd: function (args) {
        if (!args[0]) return setCwd(HOME);
        var node = find(args[0]);
        if (!node) return print("cd: " + args[0] + ": no such folder", "err");
        if (node.type === "dir") return setCwd(node.path);
        if (node.type === "link") return go(node.name, node.href);
        print("cd: " + args[0] + ": not a folder", "err");
      },

      cat: function (args) {
        if (!args[0]) return print("usage: cat <file or project>", "dim");
        var node = find(args[0]);
        if (!node) return print("cat: " + args[0] + ": no such file", "err");
        if (node.type === "dir") return print("cat: " + args[0] + ": is a folder, try ls", "err");
        if (node.type === "link") return go(node.name, node.href);
        if (node.type === "project") {
          print(projects[node.name].text);
          return print("").append(link("open " + node.name, node.href));
        }
        if (node.name === "contact.txt") return commands.contact();
        files[node.name]().forEach(function (text) { print(text); });
      },

      open: function (args) {
        if (!args[0]) return print("usage: open <project>", "dim");
        var node = find(args[0]);
        if (!node) return print("open: " + args[0] + ": not found, try ls", "err");
        if (node.type === "dir") return commands.ls([node.path]);
        if (node.type === "file") return commands.cat([args[0]]);
        go(node.name, node.href);
      },

      theme: function (args) {
        var root = document.documentElement;
        var now = root.dataset.theme ||
          (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
        var next = args[0] || (now === "dark" ? "light" : "dark");
        if (next !== "light" && next !== "dark") return print("usage: theme [light|dark]", "dim");
        if (next !== now) document.getElementById("theme-toggle").click();
        print("theme: " + next, "dim");
      },

      contact: function () {
        var p = print("");
        document.querySelectorAll("#contact .social a").forEach(function (a, i) {
          if (i) p.append("  ");
          p.append(link(a.textContent, a.href));
        });
      },

      whoami: function () {
        print(tidy(document.querySelector(".hero h1 .sr-only")));
        print(tidy(document.querySelector(".hero .tagline")), "dim");
      },

      pwd: function () { print(cwd); },
      date: function () { print(new Date().toString()); },
      echo: function (args) { print(args.join(" ") || "\u00a0"); },
      history: function () {
        typed.forEach(function (line, i) { print(i + 1 + "  " + line); });
      },
      clear: function () { out.textContent = ""; },
      sudo: function () { print("not your keys, not your sudo", "err"); }
    };

    function setCwd(path) {
      cwd = path;
      cwdLabel.textContent = path === HOME ? "" : path.split("/").pop();
    }

    function run(line) {
      line = line.trim();
      if (!line) return;
      typed.push(line);
      cursor = typed.length;
      var echoed = print("", "cmd");
      if (cwd !== HOME) echoed.append(cwd.split("/").pop() + " ");
      echoed.append(make("span", "sh", "$"), " ", make("span", "bin", line));
      var args = line.split(/\s+/);
      var name = args.shift().toLowerCase();
      if (has(commands, name)) commands[name](args);
      else print(name + ": command not found, try help", "err");
      /* Show the newest command from its first line, even after long output. */
      if (out.contains(echoed)) {
        out.scrollTop += echoed.getBoundingClientRect().top - out.getBoundingClientRect().top;
      }
    }

    /* Tab completion ----------------------------------------------------- */

    function candidates(value) {
      var cut = value.lastIndexOf(" ") + 1;
      var word = value.slice(cut);
      var pool;
      if (!cut) {
        pool = Object.keys(commands);
      } else if (word.indexOf("/") !== -1) {
        var base = word.slice(0, word.lastIndexOf("/") + 1);
        var node = find(base);
        pool = node && node.type === "dir" ? dirs[node.path].map(function (n) { return base + n; }) : [];
      } else {
        pool = dirs[cwd].concat(dirs[PROJECTS], Object.keys(projects));
      }
      var hits = pool.filter(function (n, i) {
        if (pool.indexOf(n) !== i || n.indexOf(word) !== 0) return false;
        return word || n.charAt(0) !== ".";
      });
      return { head: value.slice(0, cut), word: word, hits: hits };
    }

    /* Fills in what it can, or lists the choices once. Returns false when
       neither helps, so Tab moves on and never traps the keyboard. */
    var listed = "";
    function complete() {
      var c = candidates(input.value);
      if (!input.value || !c.hits.length) return false;
      var common = c.hits.reduce(function (a, b) {
        while (b.indexOf(a) !== 0) a = a.slice(0, -1);
        return a;
      });
      if (common === c.word) {
        if (c.hits.length === 1 || listed === input.value) return false;
        listed = input.value;
        print(c.hits.join("  "), "dim");
        out.scrollTop = out.scrollHeight;
        return true;
      }
      var finished = c.hits.length === 1 && !/\/$/.test(common);
      input.value = c.head + common + (finished ? " " : "");
      return true;
    }

    /* Events ------------------------------------------------------------- */

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var line = input.value;
      input.value = "";
      run(line);
    });

    input.addEventListener("keydown", function (event) {
      if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if (event.key === "Tab") {
        if (complete()) event.preventDefault();
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        if (!typed.length) return;
        event.preventDefault();
        cursor += event.key === "ArrowUp" ? -1 : 1;
        cursor = Math.max(0, Math.min(typed.length, cursor));
        input.value = typed[cursor] || "";
      }
    });

    /* Tapped commands leave focus alone, so phones do not open a keyboard. */
    chips.addEventListener("click", function (event) {
      var button = event.target.closest("button");
      if (button) run(button.textContent);
    });
    out.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-run]");
      if (button) run(button.dataset.run);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
