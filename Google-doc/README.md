# Google Docs — LLD Notes

## 1. What are we building?

We are designing a **simple document editor**.

The current code supports:

- Adding text
- Adding images
- Adding a new line
- Adding a tab space
- Rendering the document
- Saving the document

The important part is not the UI. We are learning how the **objects/classes interact** and why the design is structured this way.

---

# 2. Code Structure

The code has four main parts:

```text
Document Elements
        ↓
   TextDocument
        ↓
  DocumentEditor
        ↓
   Persistence
```

More specifically:

```text
DocumentElement
      ↑
 ┌────┼───────────────┐
 │    │       │       │
Text Image  NewLine  Tab


TextDocument
      │
      └── contains DocumentElement[]


DocumentEditor
      │
      ├── TextDocument
      │
      └── Persistence
             ↑
        ┌────┴────┐
        │         │
   FileStorage  DBStorage
```

---

# 3. DocumentElement

```typescript
interface DocumentElement {
    render(): string;
}
```

`DocumentElement` is an **interface**, so think of it as a contract.

It says:

> Any object that is a `DocumentElement` must have a `render()` method that returns a string.

We have four implementations:

```text
TextElement
ImageElement
NewLineElement
TabSpaceElement
```

---

# 4. Concrete Document Elements

## TextElement

```typescript
class TextElement implements DocumentElement {
    constructor(private text: string) {}

    render(): string {
        return this.text;
    }
}
```

It stores text.

Example:

```typescript
const text = new TextElement("Hello");

text.render();
```

returns:

```text
Hello
```

---

## ImageElement

```typescript
class ImageElement implements DocumentElement {
    constructor(private imagePath: string) {}

    render(): string {
        return `[Image: ${this.imagePath}]`;
    }
}
```

It represents an image.

Example:

```typescript
const image = new ImageElement("picture.jpg");

image.render();
```

returns:

```text
[Image: picture.jpg]
```

---

# 5. Why do all these classes implement DocumentElement?

Because we want `TextDocument` to work with **any kind of document element**.

Instead of:

```typescript
TextElement[]
```

we use:

```typescript
DocumentElement[]
```

So the document can contain:

```text
TextElement
NewLineElement
TabSpaceElement
ImageElement
```

all in the same collection.

This is **polymorphism**.

The `TextDocument` does not need to know the concrete type.

It can simply do:

```typescript
element.render();
```

The actual object's `render()` method will execute.

---

# 6. TextDocument

```typescript
class TextDocument {
    private documentElements: DocumentElement[] = [];

    addElement(element: DocumentElement): void {
        this.documentElements.push(element);
    }

    render(): string {
        let result = "";

        for (const element of this.documentElements) {
            result += element.render();
        }

        return result;
    }
}
```

Its main responsibilities are:

1. Store the document elements.
2. Render all the stored elements.

For example, after:

```typescript
doc.addElement(new TextElement("Hello"));
doc.addElement(new NewLineElement());
doc.addElement(new ImageElement("cat.jpg"));
```

the document contains:

```text
documentElements
      │
      ├── TextElement("Hello")
      ├── NewLineElement
      └── ImageElement("cat.jpg")
```

When `document.render()` is called:

```text
TextElement.render()
        ↓
"Hello"

NewLineElement.render()
        ↓
"\n"

ImageElement.render()
        ↓
"[Image: cat.jpg]"
```

The results are concatenated into one string.

---

# 7. Persistence

We have another interface:

```typescript
interface Persistence {
    save(data: string): void;
}
```

Again, this is a contract.

It says:

> Any persistence implementation must provide a `save()` method.

We have two implementations:

```typescript
class FileStorage implements Persistence {
    save(data: string): void {
        console.log("Saving to file:", data);
    }
}
```

and:

```typescript
class DBStorage implements Persistence {
    save(data: string): void {
        console.log("Saving to database:", data);
    }
}
```

So:

```text
             Persistence
              ↑       ↑
              │       │
        FileStorage  DBStorage
```

The caller only needs to know that the object supports:

```typescript
save(data)
```

---

# 8. DocumentEditor

```typescript
class DocumentEditor {
    private renderedDocument = "";

    constructor(
        private document: TextDocument,
        private storage: Persistence
    ) {}
```

`DocumentEditor` is the main class through which the client performs document operations.

It has two dependencies:

```text
TextDocument
Persistence
```

These dependencies are passed through the constructor.

The editor does not create them itself.

---

## addText()

```typescript
addText(text: string): void {
    this.document.addElement(
        new TextElement(text)
    );
}
```

When the client calls:

```typescript
editor.addText("Hello");
```

the flow is:

```text
editor.addText("Hello")
        ↓
new TextElement("Hello")
        ↓
document.addElement(...)
        ↓
documentElements[]
```

---

## addImage()

```typescript
addImage(imagePath: string): void {
    this.document.addElement(
        new ImageElement(imagePath)
    );
}
```

Same idea, but it creates an `ImageElement`.

---

## addNewLine()

```typescript
addNewLine(): void {
    this.document.addElement(
        new NewLineElement()
    );
}
```

---

## addTabSpace()

```typescript
addTabSpace(): void {
    this.document.addElement(
        new TabSpaceElement()
    );
}
```

---

# 9. Client

The client is the code that actually calls the editor methods.

```typescript
const doc = new TextDocument();

const storage: Persistence = new FileStorage();

const editor = new DocumentEditor(
    doc,
    storage
);
```

Then:

```typescript
editor.addText("Hello, world!");

editor.addNewLine();

editor.addText(
    "This is a document editor."
);

editor.addNewLine();

editor.addTabSpace();

editor.addText(
    "Indented text after a tab space."
);

editor.addNewLine();

editor.addImage("picture.jpg");
```

The client is basically **simulating the actions of a user**.

In a real application, the UI would be the caller.

Conceptually:

```text
User
 ↓
UI event
 ↓
DocumentEditor method
 ↓
TextDocument
```

---

# 10. Rendering

The code has:

```typescript
renderDocument(): string {
    if (this.renderedDocument === "") {
        this.renderedDocument = this.document.render();
    }

    return this.renderedDocument;
}
```

There are two different meanings of "rendering" to keep separate.

## UI rendering

The browser/React displaying something on the screen.

That is **not implemented by this LLD**.

## Document rendering

Here:

```typescript
element.render()
```

means:

> Return the representation of that document element.

For example:

```text
TextElement.render()
        ↓
"Hello"

ImageElement.render()
        ↓
"[Image: picture.jpg]"
```

So `render()` is not necessarily being called for every character typed by the user.

---

# 11. Who calls addText()?

The class does not call its own `addText()` automatically.

Some external caller has to call it.

In our example:

```typescript
editor.addText("Hello, world!");
```

The **client** calls it.

In a real application:

```text
User types something
        ↓
UI handles the event
        ↓
UI calls editor.addText(...)
        ↓
DocumentEditor updates TextDocument
```

The LLD focuses on the domain objects, so the complete UI implementation is outside this code.

---

# 12. What does renderDocument() represent?

```typescript
editor.renderDocument();
```

means:

> Give me the current rendered representation of the document.

A UI could use this for something like a preview.

But `renderDocument()` itself is **not specifically a Preview Button**.

It is simply a method that returns the rendered document.

---

# 13. Why do we have renderedDocument?

The class has:

```typescript
private renderedDocument = "";
```

and:

```typescript
renderDocument(): string {
    if (this.renderedDocument === "") {
        this.renderedDocument = this.document.render();
    }

    return this.renderedDocument;
}
```

The intention is **caching**.

The idea is:

```text
First call
    ↓
document.render()
    ↓
store the result
    ↓
return cached result on later calls
```

This can avoid rendering the document repeatedly.

However, there is a problem.

Suppose:

```text
First render:
Hello
```

Then we add:

```text
 World
```

The cached value may still be:

```text
Hello
```

So the cache must be invalidated whenever the document changes.

For this simple application, a simpler implementation would be:

```typescript
renderDocument(): string {
    return this.document.render();
}
```

---

# 14. Why do we write `const storage: Persistence` but not `const doc: TextDocument`?

We have:

```typescript
const doc = new TextDocument();

const storage: Persistence = new FileStorage();
```

For `doc`, TypeScript can infer the type:

```typescript
doc → TextDocument
```

So this:

```typescript
const doc = new TextDocument();
```

is effectively understood as:

```typescript
const doc: TextDocument = new TextDocument();
```

For storage, we intentionally use the abstraction:

```typescript
const storage: Persistence = new FileStorage();
```

The important distinction is:

```text
Variable type        Actual object
Persistence    ←    FileStorage
```

We are saying:

> Treat this object as a `Persistence`, because the rest of the application only needs the `save()` contract.

This makes it easy to replace:

```typescript
new FileStorage()
```

with:

```typescript
new DBStorage()
```

---

# 15. Dependency Injection

This constructor:

```typescript
constructor(
    private document: TextDocument,
    private storage: Persistence
) {}
```

receives dependencies from outside.

The client creates:

```typescript
const doc = new TextDocument();
const storage: Persistence = new FileStorage();
```

and injects them:

```typescript
const editor = new DocumentEditor(
    doc,
    storage
);
```

This is **Dependency Injection**.

It also allows `DocumentEditor` to depend on the abstraction:

```text
DocumentEditor
       ↓
 Persistence
      ↑
FileStorage
```

instead of directly depending on:

```text
DocumentEditor
       ↓
FileStorage
```

This is **Dependency Inversion**.

---

# 16. OCP — An Important Limitation

We discussed whether adding a new `VideoElement` follows the Open/Closed Principle.

We can create:

```typescript
class VideoElement implements DocumentElement {
    render(): string {
        return "[Video]";
    }
}
```

`TextDocument` does not need to change because it already accepts:

```typescript
DocumentElement
```

However, our current `DocumentEditor` has specific methods:

```text
addText()
addImage()
addNewLine()
addTabSpace()
```

If we want:

```typescript
editor.addVideo(...)
```

we have to modify `DocumentEditor`.

So we should **not claim that the entire design is perfectly closed for modification**.

The `TextDocument` part is extensible, but the current `DocumentEditor` API would need modification for a new dedicated `addX()` operation.

---

# 17. SOLID Principles We Can See

## S — Single Responsibility

Different classes have focused responsibilities:

```text
TextElement    → text
ImageElement   → image
NewLineElement → newline
TextDocument   → manages document elements
FileStorage    → file saving
DBStorage      → database saving
DocumentEditor → coordinates operations
```

---

## O — Open/Closed

`TextDocument` can work with new `DocumentElement` implementations without changing its code.

But `DocumentEditor` would need a new method if we want a dedicated `addVideo()` operation.

---

## L — Liskov Substitution

Any class implementing:

```typescript
DocumentElement
```

should be usable wherever `DocumentElement` is expected.

For example:

```text
TextElement
ImageElement
NewLineElement
TabSpaceElement
```

can all be stored in:

```typescript
DocumentElement[]
```

---

## I — Interface Segregation

We have small interfaces:

```typescript
interface DocumentElement {
    render(): string;
}
```

and:

```typescript
interface Persistence {
    save(data: string): void;
}
```

They contain only the operations relevant to their responsibilities.

---

## D — Dependency Inversion

`DocumentEditor` depends on:

```typescript
Persistence
```

rather than:

```typescript
FileStorage
```

This reduces coupling between the editor and the storage implementation.

---


