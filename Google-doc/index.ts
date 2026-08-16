interface DocumentElement {
    render(): string;
}

class TextElement implements DocumentElement {
    constructor(private text: string) {}

    render(): string {
        return this.text;
    }
}

class ImageElement implements DocumentElement {
    constructor(private imagePath: string) {}

    render(): string {
        return `[Image: ${this.imagePath}]`;
    }
}

class NewLineElement implements DocumentElement {
    render(): string {
        return "\n";
    }
}

class TabSpaceElement implements DocumentElement {
    render(): string {
        return "\t";
    }
}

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

interface Persistence {
    save(data: string): void;
}

class FileStorage implements Persistence {
    save(data: string): void {
        console.log("Saving to file:", data);
    }
}

class DBStorage implements Persistence {
    save(data: string): void {
        console.log("Saving to database:", data);
    }
}

class DocumentEditor {
    private renderedDocument = "";

    constructor(
        private document: TextDocument,
        private storage: Persistence
    ) {}

    addText(text: string): void {
        this.document.addElement(
            new TextElement(text)
        );
    }

    addImage(imagePath: string): void {
        this.document.addElement(
            new ImageElement(imagePath)
        );
    }

    addNewLine(): void {
        this.document.addElement(
            new NewLineElement()
        );
    }

    addTabSpace(): void {
        this.document.addElement(
            new TabSpaceElement()
        );
    }

    renderDocument(): string {
        if (this.renderedDocument === "") {
            this.renderedDocument = this.document.render();
        }

        return this.renderedDocument;
    }

    saveDocument(): void {
        this.storage.save(
            this.renderDocument()
        );
    }
}


// Client

const doc = new TextDocument();

const storage: Persistence = new FileStorage();

const editor = new DocumentEditor(
    doc,
    storage
);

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

console.log(editor.renderDocument());

editor.saveDocument();