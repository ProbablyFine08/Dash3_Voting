// import { useEffect, useState } from "react";
import { useAuth } from "./context/AuthContext";
// import { supabase } from "./lib/supabaseClient";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";

// interface Todo {
//   id: string | number;
//   name: string;
// }

// function TodoList() {
//   const [todos, setTodos] = useState<Todo[]>([]);
//   const [errorMessage, setErrorMessage] = useState<string | null>(null);

//   useEffect(() => {
//     let isActive = true;

//     async function getTodos() {
//       const { data, error } = await supabase
//         .from("todos")
//         .select("id, name");

//       if (!isActive) {
//         return;
//       }

//       if (error) {
//         console.error("Failed to load todos:", error);
//         setErrorMessage("Unable to load todos.");
//         return;
//       }

//       setTodos(data ?? []);
//       setErrorMessage(null);
//     }

//     void getTodos();

//     return () => {
//       isActive = false;
//     };
//   }, []);

//   return (
//     <section aria-labelledby="todos-heading">
//       <h2 id="todos-heading">Todos</h2>
//       {errorMessage ? (
//         <p role="alert">{errorMessage}</p>
//       ) : (
//         <ul>
//           {todos.map((todo) => (
//             <li key={todo.id}>{todo.name}</li>
//           ))}
//         </ul>
//       )}
//     </section>
//   );
// }

function App() {
  const { isAuthenticated } = useAuth();

  return isAuthenticated ? (
    <>
      <Dashboard />
      {/* <TodoList /> */}
    </>
  ) : (
    <AuthPage />
  );
}

export default App;
