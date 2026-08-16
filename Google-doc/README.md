# Google Docs — LLD Notes

## 1. What are we designing?

A simplified document editor that can:

- Add text
- Add images
- Add new lines
- Add tab spaces
- Render the document
- Save the document

The goal is to understand the **LLD design and object relationships**, not the complete UI.

---

## 2. Main Classes

```text
DocumentEditor
     │
     ├──────────────→ TextDocument
     │
     └──────────────→ Persistence
                         ↑
                    ┌────┴────┐
                    │         │
               FileStorage  DBStorage


TextDocument
     │
     └──→ DocumentElement[]
              ↑
       ┌──────┼───────────────┐
       │      │       │       │
      Text   Image  NewLine  Tab
```

### Responsibilities

| Class / Interface | Responsibility |
|---|---|
| `DocumentEditor` | Provides document operations and coordinates them |
| `TextDocument` | Stores document elements and renders them |
| `DocumentElement` | Contract for document elements |
| `TextElement` | Stores and renders text |
| `ImageElement` | Stores and renders an image |
| `NewLineElement` | Represents a line break |
| `TabSpaceElement` | Represents a tab |
| `Persistence` | Contract for saving |
| `FileStorage` | File-based persistence |
| `DBStorage` | Database persistence |

---

## 3. DocumentElement

```typescript
interface DocumentElement {
    render(): string;
}
```

Think of an interface as a **contract**.

It says:

> Every document element must provide `render()`.

Different elements implement it differently.

```typescript
class TextElement implements DocumentElement {
    constructor(private text: string) {}

    render(): string {
        return this.text;
    }
}
```

```typescript
class ImageElement implements DocumentElement {
    constructor(private imagePath: string) {}

    render(): string {
        return `[Image: ${this.imagePath}]`;
    }
}
```

So both can be treated as `DocumentElement`.

---

## 4. Why `DocumentElement[]`?

`TextDocument` stores:

```typescript
private documentElements: DocumentElement[] = [];
```

The array can contain:

```text
TextElement
ImageElement
NewLineElement
TabSpaceElement
```

The document does not need to know the concrete type.

It simply does:

```typescript
element.render();
```

The correct implementation of `render()` is called based on the actual object.

This is **polymorphism**.

---

## 5. TextDocument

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

Its main job is to:

1. Store document elements.
2. Render all stored elements.

Example internal state:

```text
TextDocument
    │
    └── documentElements
          ├── TextElement("Hello")
          ├── NewLineElement
          └── ImageElement("photo.jpg")
```

---

## 6. What does `render()` mean?

There are two different ideas that should not be confused.

### UI rendering

The browser/React displays things on the screen while the user interacts with the application.

That is **outside this LLD**.

### Document rendering

Here:

```typescript
element.render()
```

means:

> Give me the representation of this document element.

For example:

```text
TextElement.render()
        ↓
"Hello"

ImageElement.render()
        ↓
"[Image: photo.jpg]"
```

It does **not** mean that `TextElement.render()` is displaying every character on the screen in real time.

---

## 7. Who calls `addText()`?

The LLD classes do not call it automatically.

The **client/UI layer** is the caller.

For example:

```typescript
editor.addText("Hello");
```

In a real application, the flow would conceptually be:

```text
User
  ↓
UI event
  ↓
DocumentEditor.addText()
  ↓
TextElement created
  ↓
TextDocument.addElement()
```

The client code in our example simply simulates the user's actions.

---

## 8. Rendering Flow

Suppose the user adds:

```text
Hello My self is Jitesh
```

The flow is:

```text
editor.addText(...)
        ↓
new TextElement(...)
        ↓
TextDocument.documentElements[]
```

Later, when the application asks for the rendered document:

```text
editor.renderDocument()
        ↓
document.render()
        ↓
element.render()
        ↓
TextElement.render()
        ↓
"Hello My self is Jitesh"
```

`renderDocument()` can therefore be thought of as an operation that the UI could use for something such as a preview, but the method itself is not specifically a "Preview button".

---

## 9. `renderedDocument` and Caching

The original implementation had:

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

The intention is to **cache** the rendered result.

Instead of rendering repeatedly:

```text
First call
   ↓
document.render()
   ↓
save result
   ↓
reuse result on later calls
```

However, the document is mutable.

If we render once:

```text
Hello
```

and then add:

```text
 World
```

the cached value could still be:

```text
Hello
```

Therefore, the cache would need invalidation whenever the document changes.

For this simple design, directly doing:

```typescript
renderDocument(): string {
    return this.document.render();
}
```

is simpler and safer.

---

## 10. Persistence

We use:

```typescript
interface Persistence {
    save(data: string): void;
}
```

Implementations:

```text
             Persistence
                ↑
          ┌─────┴─────┐
          │           │
     FileStorage   DBStorage
```

The important line is:

```typescript
const storage: Persistence = new FileStorage();
```

TypeScript understands the concrete type of:

```typescript
new FileStorage()
```

but we intentionally expose it as the abstraction:

```typescript
Persistence
```

This means `DocumentEditor` only cares that the object can:

```typescript
save(data)
```

It does not care whether the implementation saves to a file or database.

---

## 11. Dependency Injection

`DocumentEditor` receives its dependencies through the constructor:

```typescript
constructor(
    private document: TextDocument,
    private storage: Persistence
) {}
```

The objects are created outside:

```typescript
const doc = new TextDocument();

const storage: Persistence = new FileStorage();

const editor = new DocumentEditor(
    doc,
    storage
);
```

This is **Dependency Injection**.

The important design decision is that `DocumentEditor` depends on:

```text
Persistence
```

rather than directly depending on:

```text
FileStorage
```

This is **Dependency Inversion**.

---

## 12. SOLID in This Design

### S — Single Responsibility

Responsibilities are separated:

```text
TextElement    → text representation
ImageElement   → image representation
TextDocument   → document elements
FileStorage    → file saving
DBStorage      → database saving
DocumentEditor → coordinates operations
```

### O — Open/Closed

`TextDocument` works with the `DocumentElement` abstraction.

We can add:

```typescript
class VideoElement implements DocumentElement {
    render(): string {
        return "[Video]";
    }
}
```

without changing `TextDocument`.

However, the current `DocumentEditor` has methods like:

```text
addText()
addImage()
addNewLine()
addTabSpace()
```

So if we specifically want:

```text
addVideo()
```

we would need to modify `DocumentEditor`.

This is an important limitation we identified while studying the design.

### L — Liskov Substitution

Any implementation of `DocumentElement` can be used where `DocumentElement` is expected, provided it follows the contract:

```typescript
render(): string;
```

### I — Interface Segregation

The interfaces are small and focused:

```text
DocumentElement → render()
Persistence      → save()
```

### D — Dependency Inversion

`DocumentEditor` depends on the `Persistence` abstraction instead of a concrete storage class.

---

## 13. UML vs Code

The UML diagram provided with the course contains a `DocumentRenderer`.

However, the Java code we were given **does not contain a `DocumentRenderer` class**.

In the provided implementation, rendering is handled by:

```text
Document
   ↓
render()
```

and called through:

```text
DocumentEditor
   ↓
renderDocument()
```

Therefore, our TypeScript conversion follows the **provided Java code**, not the extra `DocumentRenderer` shown in the UML.

This difference is worth noticing instead of assuming that the diagram and implementation are identical.

---

## 14. Mental Model

Remember the design like this:

> **DocumentEditor** = coordinator  
> **TextDocument** = stores the document  
> **DocumentElement** = contract for things inside the document  
> **Text/Image/NewLine/Tab** = concrete elements  
> **Persistence** = saving contract  
> **FileStorage/DBStorage** = saving implementations
