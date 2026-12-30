interface QuizPresentationQuestion {
 readonly id: string;
 readonly prompt: string;
 readonly why: string;
 readonly choices: readonly string[];
 readonly answer: number;
 readonly canonicalOrder: readonly number[];
}
interface QuizPresentationAuthored {
 readonly id:string;
 readonly prompt:string;
 readonly why:string;
 readonly choices:readonly string[];
 readonly answer:number;
}
interface QuizPresentationAPI {
 prepare(questions:readonly QuizPresentationAuthored[],random?:()=>number):readonly QuizPresentationQuestion[];
 shuffleChoices(choices:readonly string[],canonicalAnswer:number,random:()=>number):Readonly<Pick<QuizPresentationQuestion,"choices"|"answer"|"canonicalOrder">>;
 grade(choice:number,question:Pick<QuizPresentationQuestion,"answer"|"canonicalOrder">):Readonly<{correct:boolean,canonicalChoice:number}>|null;
}
interface Window { SchoolQuizPresentation:QuizPresentationAPI }
declare const module: { exports: unknown } | undefined;
declare var SchoolQuizPresentation:QuizPresentationAPI;
