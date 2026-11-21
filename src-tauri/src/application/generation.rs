use std::sync::{Mutex, PoisonError};

#[derive(Default)]
pub struct Generation(Mutex<u64>);

impl Generation {
    pub fn next(&self) -> u64 {
        let mut current = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        *current += 1;
        *current
    }

    pub fn if_current<T>(&self, generation: u64, change: impl FnOnce() -> T) -> Option<T> {
        let current = self.0.lock().unwrap_or_else(PoisonError::into_inner);
        (*current == generation).then(change)
    }
}